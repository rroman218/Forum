import { Router } from 'express';
import pool from '../db';
import requireAuth from '../middleware/auth';
import { QUESTION_SELECT } from '../utils/questions';

const router = Router();

async function getProfile(userId: number) {
  const result = await pool.query(
    `SELECT u.id, u.name, u.created_at,
            (SELECT COUNT(*)::int FROM questions q
             WHERE q.author_id = u.id AND q.moderation_status <> 'rejected') AS questions_count,
            (SELECT COUNT(*)::int FROM answers a
             WHERE a.author_id = u.id AND a.moderation_status <> 'rejected') AS answers_count,
            (SELECT COUNT(*)::int FROM answers a
             WHERE a.author_id = u.id AND a.is_accepted = true
               AND a.moderation_status <> 'rejected') AS accepted_count,
            (SELECT COUNT(*)::int FROM comments c
             WHERE c.author_id = u.id AND c.moderation_status = 'approved') AS comments_count
     FROM users u
     WHERE u.id = $1`,
    [userId]
  );

  const user = result.rows[0];
  if (!user) return null;

  const questions = await pool.query(
    QUESTION_SELECT +
      ` WHERE q.author_id = $1
          AND q.moderation_status <> 'rejected'
        ORDER BY q.created_at DESC`,
    [userId]
  );

  return { ...user, questions: questions.rows };
}

// Цей маршрут має бути перед /users/:id, щоб "me" не сприймалося як ID.
router.get('/users/me', requireAuth, async (req, res) => {
  const profile = await getProfile(Number(req.userId));

  if (!profile) {
    res.status(404).json({ error: 'Користувача не знайдено' });
    return;
  }

  res.json(profile);
});

router.get('/users/:id', async (req, res) => {
  const userId = Number(req.params.id);

  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(400).json({ error: 'Некоректний ID користувача' });
    return;
  }

  const profile = await getProfile(userId);

  if (!profile) {
    res.status(404).json({ error: 'Користувача не знайдено' });
    return;
  }

  res.json(profile);
});

router.put('/users/me', requireAuth, async (req, res) => {
  const name = req.body?.name;

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 50) {
    res.status(400).json({ error: "Ім'я має містити від 2 до 50 символів" });
    return;
  }

  const result = await pool.query(
    `UPDATE users
     SET name = $1
     WHERE id = $2
     RETURNING id, name, email, created_at`,
    [name.trim(), req.userId]
  );

  if (!result.rows[0]) {
    res.status(404).json({ error: 'Користувача не знайдено' });
    return;
  }

  res.json(result.rows[0]);
});

export default router;
