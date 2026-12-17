import { Router } from 'express';
import pool from '../db';
import requireAuth from '../middleware/auth';
import requireModerator, { isModeratorRole } from '../middleware/role';

const router = Router();

type TargetType = 'question' | 'answer' | 'comment';

const TABLES: Record<TargetType, string> = {
  question: 'questions',
  answer: 'answers',
  comment: 'comments',
};

const isTargetType = (value: string): value is TargetType =>
  value === 'question' || value === 'answer' || value === 'comment';

// Остання AI-перевірка для кожного запису.
const LATEST_REQUEST = (type: TargetType, alias: string) => `
  LEFT JOIN LATERAL (
    SELECT id, reason, confidence
    FROM ai_requests
    WHERE target_type = '${type}' AND target_id = ${alias}.id
    ORDER BY created_at DESC, id DESC
    LIMIT 1
  ) r ON true`;

const QUEUE_SQL = `
  SELECT 'question' AS target_type, q.id AS target_id, q.id AS question_id,
         q.title, q.body, u.name AS author_name, q.created_at,
         r.id AS request_id, r.reason, r.confidence
  FROM questions q
  JOIN users u ON u.id = q.author_id
  ${LATEST_REQUEST('question', 'q')}
  WHERE q.moderation_status = $1

  UNION ALL

  SELECT 'comment' AS target_type, c.id AS target_id, c.question_id,
         qq.title, c.body, u.name AS author_name, c.created_at,
         r.id AS request_id, r.reason, r.confidence
  FROM comments c
  JOIN users u ON u.id = c.author_id
  JOIN questions qq ON qq.id = c.question_id
  ${LATEST_REQUEST('comment', 'c')}
  WHERE c.moderation_status = $1

  UNION ALL

  SELECT 'answer' AS target_type, a.id AS target_id, a.question_id,
         qq.title, a.body, u.name AS author_name, a.created_at,
         r.id AS request_id, r.reason, r.confidence
  FROM answers a
  JOIN users u ON u.id = a.author_id
  JOIN questions qq ON qq.id = a.question_id
  ${LATEST_REQUEST('answer', 'a')}
  WHERE a.moderation_status = $1

  ORDER BY created_at`;

// Чи є поточний користувач модератором (для frontend: показати чергу чи ні)
router.get('/moderation/access', requireAuth, async (req, res) => {
  const result = await pool.query<{ role: string }>('SELECT role FROM users WHERE id = $1', [req.userId]);
  res.json({ moderator: isModeratorRole(result.rows[0]?.role) });
});

// Лічильники для сторінки «Модерація»
router.get('/moderation/stats', requireAuth, requireModerator, async (req, res) => {
  const result = await pool.query<{ status: string; n: number }>(
    `SELECT status, SUM(n)::int AS n FROM (
       SELECT moderation_status AS status, COUNT(*) AS n FROM questions GROUP BY 1
       UNION ALL
       SELECT moderation_status AS status, COUNT(*) AS n FROM comments GROUP BY 1
       UNION ALL
       SELECT moderation_status AS status, COUNT(*) AS n FROM answers GROUP BY 1
     ) t GROUP BY status`
  );

  const stats = { pending: 0, approved: 0, needs_review: 0, rejected: 0 };
  for (const row of result.rows) {
    if (row.status in stats) stats[row.status as keyof typeof stats] = row.n;
  }
  res.json(stats);
});

// Черга для модератора. ?status=rejected показує відхилені (на випадок помилки AI)
router.get('/moderation/queue', requireAuth, requireModerator, async (req, res) => {
  const status = req.query.status === 'rejected' ? 'rejected' : 'needs_review';
  const result = await pool.query(QUEUE_SQL, [status]);
  res.json(result.rows);
});

// Результат останньої модерації для бейджа
router.get('/moderation/:type/:id', async (req, res) => {
  const type = String(req.params.type);
  const id = Number(req.params.id);

  if (!isTargetType(type) || !Number.isInteger(id)) {
    res.status(404).json({ error: 'Не знайдено' });
    return;
  }

  const result = await pool.query(
    `SELECT verdict, reason, confidence, manual_verdict,
            COALESCE(manual_verdict, verdict) AS final_verdict, created_at
     FROM ai_requests
     WHERE target_type = $1 AND target_id = $2
     ORDER BY created_at DESC, id DESC
     LIMIT 1`,
    [type, id]
  );
  res.json(result.rows[0] ?? null);
});

// Ручне рішення модератора
router.patch('/moderation/:type/:id', requireAuth, requireModerator, async (req, res) => {
  const type = String(req.params.type);
  const id = Number(req.params.id);
  const verdict: unknown = req.body?.verdict;

  if (!isTargetType(type) || !Number.isInteger(id)) {
    res.status(404).json({ error: 'Не знайдено' });
    return;
  }
  if (verdict !== 'approved' && verdict !== 'rejected') {
    res.status(400).json({ error: 'verdict має бути approved або rejected' });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const updated = await client.query(
      `UPDATE ${TABLES[type]} SET moderation_status = $1 WHERE id = $2 RETURNING id`,
      [verdict, id]
    );
    if (!updated.rowCount) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Не знайдено' });
      return;
    }

    const marked = await client.query(
      `UPDATE ai_requests SET manual_verdict = $1, reviewed_by = $2
       WHERE id = (
         SELECT id FROM ai_requests
         WHERE target_type = $3 AND target_id = $4
         ORDER BY created_at DESC, id DESC LIMIT 1
       )`,
      [verdict, req.userId, type, id]
    );

    // якщо AI-запису не було (наприклад, збій до запису), зберігаємо слід рішення
    if (!marked.rowCount) {
      await client.query(
        `INSERT INTO ai_requests (user_id, target_type, target_id, verdict, reason, confidence, manual_verdict, reviewed_by)
         VALUES ($1, $2, $3, 'needs_review', 'Рішення модератора без запису AI', 0, $4, $1)`,
        [req.userId, type, id, verdict]
      );
    }

    await client.query('COMMIT');
    res.json({ ok: true, target_type: type, target_id: id, moderation_status: verdict });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

export default router;
