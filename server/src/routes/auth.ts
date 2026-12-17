import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import pool from '../db';
import requireAuth from '../middleware/auth';
import { UserRow } from '../types/models';

const router = Router();

function createToken(userId: number): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET не налаштовано');
  return jwt.sign({ userId }, secret, { expiresIn: '7d' });
}

router.post('/auth/register', async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 50) {
    res.status(400).json({ error: "Ім'я має містити від 2 до 50 символів" });
    return;
  }
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    res.status(400).json({ error: 'Некоректний email' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    res.status(400).json({ error: 'Пароль має містити від 8 до 72 символів' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);

  if (existing.rows.length > 0) {
    res.status(409).json({ error: 'Користувач з таким email уже існує' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await pool.query<Omit<UserRow, 'password_hash'>>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name.trim(), cleanEmail, passwordHash]
    );

    const user = result.rows[0];
    const token = createToken(user.id);

    // Повертаємо token так само, як під час входу:
    // frontend може одразу встановити авторизовану сесію.
    res.status(201).json({ token, user });
  } catch (error) {
    // Захист від одночасної реєстрації з однаковою адресою.
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      res.status(409).json({ error: 'Користувач з таким email уже існує' });
      return;
    }
    throw error;
  }
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    res.status(400).json({ error: 'Введіть email і пароль' });
    return;
  }

  const result = await pool.query<UserRow>(
    'SELECT * FROM users WHERE email = $1',
    [email.trim().toLowerCase()]
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    res.status(401).json({ error: 'Невірний email або пароль' });
    return;
  }

  const token = createToken(user.id);

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      created_at: user.created_at,
    },
  });
});

router.get('/auth/me', requireAuth, async (req, res) => {
  const result = await pool.query<Omit<UserRow, 'password_hash'>>(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [req.userId]
  );

  if (!result.rows[0]) {
    res.status(404).json({ error: 'Користувача не знайдено' });
    return;
  }

  res.json(result.rows[0]);
});

export default router;
