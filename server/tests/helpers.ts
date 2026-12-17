// Спільна підготовка для тестів: тестова база, сервер на вільному порту, підміна AI.
import fs from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import jwt from 'jsonwebtoken';
import type { Pool } from 'pg';

const TEST_DB = process.env.TEST_DATABASE_URL;
if (!TEST_DB || !/test/i.test(new URL(TEST_DB).pathname)) {
  throw new Error(
    'Задайте TEST_DATABASE_URL на окрему базу, у назві якої є "test" (наприклад, studentqa_test).'
  );
}
process.env.DATABASE_URL = TEST_DB;
process.env.JWT_SECRET = 'test-secret';
process.env.GROQ_API_KEY = 'test-key';
process.env.AI_DAILY_LIMIT = '20';

export const TARAS = 1;
export const ROMA = 2;
export const MODERATOR = 3;

export type AiMode = 'approved' | 'rejected' | 'needs_review' | 'down' | 'garbage';
let aiMode: AiMode = 'approved';
let aiCalls = 0;
const realFetch = globalThis.fetch;

globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url =
    typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!url.includes('groq.com')) return realFetch(input, init);
  aiCalls++;
  const mode = aiMode;
  if (mode === 'down') {
    return new Response(JSON.stringify({ error: { code: 403, message: 'denied' } }), {
      status: 403,
    });
  }
  if (mode === 'garbage') {
    return new Response(
      JSON.stringify({ choices: [{ message: { content: 'sorry, no json' } }] }),
      { status: 200 }
    );
  }
  const reasons = {
    approved: 'Study topic, no violations',
    rejected: 'Advertising of paid work',
    needs_review: 'Not sure',
  };
  const content = JSON.stringify({ verdict: mode, reason: reasons[mode], confidence: 0.9 });
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
}) as typeof fetch;

export const setAi = (mode: AiMode) => {
  aiMode = mode;
};
export const getAiCalls = () => aiCalls;

export const validQuestion = {
  title: 'Що таке нормалізація бази даних?',
  body: 'Поясніть, навіщо потрібні нормальні форми і чим 2NF відрізняється від 3NF.',
  discipline: 'Бази даних',
  tags: ['SQL'],
};

export interface TestHarness {
  pool: Pool;
  call: (method: string, url: string, userId?: number, body?: unknown) => Promise<{ status: number; body: any }>;
  reset: () => Promise<void>;
  seed: (type: 'question' | 'answer' | 'comment', status: string, authorId?: number) => Promise<number>;
  close: () => Promise<void>;
}

let harnessPromise: Promise<TestHarness> | null = null;
let activeSuites = 0;

async function createHarness(): Promise<TestHarness> {
  const { default: pool } = await import('../src/db');
  const sql = (file: string) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

  await pool.query(sql('schema.sql'));
  await pool.query(sql('moderation_manual.sql'));

  const app = express();
  app.use(express.json());
  app.use(
    '/api',
    (await import('../src/routes/questions')).default,
    (await import('../src/routes/answers')).default,
    (await import('../src/routes/moderation')).default
  );
  app.use(
    (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error(err);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  );

  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  async function call(method: string, url: string, userId?: number, body?: unknown) {
    const res = await fetch(base + url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(userId ? { Authorization: `Bearer ${jwt.sign({ userId }, 'test-secret')}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  async function reset() {
    aiMode = 'approved';
    aiCalls = 0;
    await pool.query('DELETE FROM ai_requests');
    await pool.query('DELETE FROM comments');
    await pool.query('DELETE FROM answers WHERE id > 2');
    await pool.query('DELETE FROM questions WHERE id > 3');
    await pool.query(`UPDATE questions SET moderation_status = 'approved', views = 0`);
    await pool.query(`UPDATE comments SET moderation_status = 'approved'`);
    await pool.query(`UPDATE answers SET moderation_status = 'approved'`);
  }

  async function seed(
    type: 'question' | 'answer' | 'comment',
    status: string,
    authorId = ROMA
  ): Promise<number> {
    let id: number;
    if (type === 'question') {
      const result = await pool.query(
        `INSERT INTO questions (title, body, discipline, author_id, moderation_status)
         VALUES ('Тестове запитання для черги', 'Текст тестового запитання для черги модерації.', 'Бази даних', $1, $2) RETURNING id`,
        [authorId, status]
      );
      id = result.rows[0].id;
    } else if (type === 'answer') {
      const result = await pool.query(
        `INSERT INTO answers (body, question_id, author_id, moderation_status)
         VALUES ('Тестова відповідь для черги', 1, $1, $2) RETURNING id`,
        [authorId, status]
      );
      id = result.rows[0].id;
    } else {
      const result = await pool.query(
        `INSERT INTO comments (body, question_id, author_id, moderation_status)
         VALUES ('Тестовий коментар для черги', 1, $1, $2) RETURNING id`,
        [authorId, status]
      );
      id = result.rows[0].id;
    }
    await pool.query(
      `INSERT INTO ai_requests (user_id, target_type, target_id, verdict, reason, confidence)
       VALUES ($1, $2, $3, $4, 'Not sure', 0.4)`,
      [authorId, type, id, status === 'pending' ? 'needs_review' : status]
    );
    return id;
  }

  async function close() {
    activeSuites = Math.max(0, activeSuites - 1);
    if (activeSuites > 0) return;

    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await pool.end();
    harnessPromise = null;
  }

  return { pool, call, reset, seed, close };
}

export async function setup(): Promise<TestHarness> {
  activeSuites++;
  if (!harnessPromise) {
    harnessPromise = createHarness().catch((err) => {
      harnessPromise = null;
      activeSuites = 0;
      throw err;
    });
  }
  return harnessPromise;
}
