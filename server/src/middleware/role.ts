import { Request, Response, NextFunction } from 'express';
import pool from '../db';

export const isModeratorRole = (role: string | undefined): boolean => role === 'moderator' || role === 'admin';

// Ставиться ПІСЛЯ requireAuth. Роль беремо з бази, а не з токена,
// щоб зміна ролі діяла одразу.
export default async function requireModerator(req: Request, res: Response, next: NextFunction): Promise<void> {
  const result = await pool.query<{ role: string }>('SELECT role FROM users WHERE id = $1', [req.userId]);
  const role = result.rows[0]?.role;

  if (!isModeratorRole(role)) {
    res.status(403).json({ error: 'Доступ лише для модераторів' });
    return;
  }
  next();
}