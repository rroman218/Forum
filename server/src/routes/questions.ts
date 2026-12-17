import { Router } from 'express';
import pool from '../db';
import requireAuth from '../middleware/auth';
import { QUESTION_SELECT, validateQuestion, parseTags } from '../utils/questions';
import { moderateAndSave, aiLimiter } from '../ai/moderation';
import { QuestionRow } from '../types/models';

const router = Router();

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value ? value : undefined;

const parseId = (rawId: string | string[] | undefined): number | null => {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

async function getCanonicalDiscipline(value: string): Promise<string> {
  const result = await pool.query<{ name: string }>(
    `INSERT INTO disciplines (name)
     VALUES ($1)
     ON CONFLICT (LOWER(name)) DO UPDATE SET name = disciplines.name
     RETURNING name`,
    [value]
  );
  return result.rows[0].name;
}

router.get('/questions', async (req, res) => {
  const search = asString(req.query.search);
  const discipline = asString(req.query.discipline);
  const tag = asString(req.query.tag);

  const conditions: string[] = [`q.moderation_status <> 'rejected'`];
  const params: string[] = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(q.title ILIKE $${params.length} OR q.body ILIKE $${params.length})`);
  }
  if (discipline) {
    params.push(discipline);
    conditions.push(`q.discipline = $${params.length}`);
  }
  if (tag) {
    params.push(tag);
    conditions.push(`$${params.length} = ANY(q.tags)`);
  }

  const where = ' WHERE ' + conditions.join(' AND ');
  const result = await pool.query(QUESTION_SELECT + where + ' ORDER BY q.created_at DESC', params);
  res.json(result.rows);
});

router.get('/tags', async (_req, res) => {
  const result = await pool.query(
    `SELECT tag, COUNT(*)::int AS count
     FROM questions, unnest(tags) AS tag
     WHERE moderation_status <> 'rejected'
     GROUP BY tag
     ORDER BY count DESC, tag`
  );
  res.json(result.rows);
});

router.get('/disciplines', async (_req, res) => {
  const result = await pool.query(
    `SELECT d.name AS discipline, COUNT(q.id)::int AS count
     FROM disciplines d
     LEFT JOIN questions q
       ON LOWER(q.discipline) = LOWER(d.name)
       AND q.moderation_status <> 'rejected'
     GROUP BY d.id, d.name
     ORDER BY d.name`
  );
  res.json(result.rows);
});

router.get('/questions/:id', async (req, res) => {
  const questionId = parseId(req.params.id);
  if (!questionId) {
    res.status(400).json({ error: 'Некоректний ID запитання' });
    return;
  }

  const viewed = await pool.query(
    `UPDATE questions
     SET views = views + 1
     WHERE id = $1 AND moderation_status <> 'rejected'
     RETURNING id`,
    [questionId]
  );
  if (!viewed.rowCount) {
    res.status(404).json({ error: 'Запитання не знайдено' });
    return;
  }

  const result = await pool.query(QUESTION_SELECT + ' WHERE q.id = $1', [questionId]);
  const question = result.rows[0];
  if (!question) {
    res.status(404).json({ error: 'Запитання не знайдено' });
    return;
  }

  const [answers, comments] = await Promise.all([
    pool.query(
      `SELECT a.*, u.name AS author_name
       FROM answers a
       JOIN users u ON u.id = a.author_id
       WHERE a.question_id = $1 AND a.moderation_status <> 'rejected'
       ORDER BY a.is_accepted DESC, a.created_at ASC`,
      [question.id]
    ),
    pool.query(
      `SELECT c.*, u.name AS author_name
       FROM comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.question_id = $1 AND c.moderation_status = 'approved'
       ORDER BY c.created_at ASC`,
      [question.id]
    ),
  ]);

  res.json({ ...question, answers: answers.rows, comments: comments.rows });
});

router.post('/questions/:id/comments', requireAuth, aiLimiter, async (req, res) => {
  const questionId = parseId(req.params.id);
  if (!questionId) {
    res.status(400).json({ error: 'Некоректний ID запитання' });
    return;
  }

  const body = req.body?.body;
  if (typeof body !== 'string' || body.trim().length < 2 || body.trim().length > 2000) {
    res.status(400).json({ error: 'Коментар має містити від 2 до 2000 символів' });
    return;
  }

  const question = await pool.query<{ id: number; title: string; body: string; discipline: string }>(
    `SELECT id, title, body, discipline
     FROM questions
     WHERE id = $1 AND moderation_status <> 'rejected'`,
    [questionId]
  );
  if (!question.rows[0]) {
    res.status(404).json({ error: 'Запитання не знайдено' });
    return;
  }

  const result = await pool.query(
    `INSERT INTO comments (body, question_id, author_id, moderation_status)
     VALUES ($1, $2, $3, 'pending') RETURNING *`,
    [body.trim(), questionId, req.userId]
  );
  const comment = result.rows[0];
  const moderation = await moderateAndSave(
    req.userId!,
    'comment',
    comment.id,
    `Дисципліна: ${question.rows[0].discipline}\nЗапитання: ${question.rows[0].title}\n${question.rows[0].body}\nКоментар: ${comment.body}`
  );

  if (moderation.verdict === 'rejected') {
    res.status(422).json({ error: 'Коментар не пройшов модерацію', reason: moderation.reason });
    return;
  }

  res.status(201).json({ ...comment, moderation_status: moderation.verdict, moderation });
});

router.post('/questions', requireAuth, aiLimiter, async (req, res) => {
  const error = validateQuestion(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  const { title, body, discipline, tags } = req.body;
  const canonicalDiscipline = await getCanonicalDiscipline(
    discipline.trim().replace(/\s+/g, ' ')
  );

  const result = await pool.query<QuestionRow>(
    `INSERT INTO questions (title, body, discipline, author_id, tags, moderation_status)
     VALUES ($1, $2, $3, $4, $5, 'pending') RETURNING *`,
    [title.trim(), body.trim(), canonicalDiscipline, req.userId, parseTags(tags)]
  );
  const question = result.rows[0];

  const moderation = await moderateAndSave(req.userId!, 'question', question.id, `${question.title}\n\n${question.body}`);

  if (moderation.verdict === 'rejected') {
    res.status(422).json({ error: 'Запитання не пройшло модерацію', reason: moderation.reason });
    return;
  }

  res.status(201).json({ ...question, moderation_status: moderation.verdict, moderation });
});

router.put('/questions/:id', requireAuth, aiLimiter, async (req, res) => {
  const questionId = parseId(req.params.id);
  if (!questionId) {
    res.status(400).json({ error: 'Некоректний ID запитання' });
    return;
  }

  const found = await pool.query<QuestionRow>('SELECT * FROM questions WHERE id = $1', [questionId]);
  const old = found.rows[0];

  if (!old) {
    res.status(404).json({ error: 'Запитання не знайдено' });
    return;
  }
  if (old.author_id !== req.userId) {
    res.status(403).json({ error: 'Редагувати можна лише власні запитання' });
    return;
  }

  const updated = {
    title: (req.body.title ?? old.title) as string,
    body: (req.body.body ?? old.body) as string,
    discipline: (req.body.discipline ?? old.discipline) as string,
  };
  const error = validateQuestion(updated);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  const tags = req.body.tags !== undefined ? parseTags(req.body.tags) : old.tags;
  const canonicalDiscipline = await getCanonicalDiscipline(
    updated.discipline.trim().replace(/\s+/g, ' ')
  );

  const result = await pool.query<QuestionRow>(
    `UPDATE questions
     SET title = $1, body = $2, discipline = $3, tags = $4, updated_at = now()
     WHERE id = $5 RETURNING *`,
    [updated.title.trim(), updated.body.trim(), canonicalDiscipline, tags, old.id]
  );
  const question = result.rows[0];

  const moderation = await moderateAndSave(req.userId!, 'question', question.id, `${question.title}\n\n${question.body}`);

  if (moderation.verdict === 'rejected') {
    res.status(422).json({ error: 'Запитання не пройшло модерацію', reason: moderation.reason });
    return;
  }

  res.json({ ...question, moderation_status: moderation.verdict, moderation });
});

router.delete('/questions/:id', requireAuth, async (req, res) => {
  const questionId = parseId(req.params.id);
  if (!questionId) {
    res.status(400).json({ error: 'Некоректний ID запитання' });
    return;
  }

  const found = await pool.query<QuestionRow>('SELECT author_id FROM questions WHERE id = $1', [questionId]);
  const question = found.rows[0];

  if (!question) {
    res.status(404).json({ error: 'Запитання не знайдено' });
    return;
  }
  if (question.author_id !== req.userId) {
    res.status(403).json({ error: 'Видаляти можна лише власні запитання' });
    return;
  }

  await pool.query('DELETE FROM questions WHERE id = $1', [questionId]);
  res.status(204).end();
});

export default router;
