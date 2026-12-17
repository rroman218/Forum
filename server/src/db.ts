import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function ensureSchema(): Promise<void> {
  await pool.query(
    'ALTER TABLE questions ADD COLUMN IF NOT EXISTS views INT NOT NULL DEFAULT 0'
  );
}

export default pool;