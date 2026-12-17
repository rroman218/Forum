import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function initializeDatabase(): Promise<void> {
  await pool.query(
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'`
  );
  await pool.query(
    `UPDATE users SET role = 'moderator' WHERE LOWER(email) = LOWER('khrystyna@test.com')`
  );
  await pool.query(`
    CREATE TABLE IF NOT EXISTS disciplines (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL
    )
  `);
  await pool.query(
    'CREATE UNIQUE INDEX IF NOT EXISTS disciplines_name_ci_idx ON disciplines (LOWER(name))'
  );
  await pool.query(`
    INSERT INTO disciplines (name)
    SELECT DISTINCT ON (LOWER(TRIM(discipline))) TRIM(discipline)
    FROM questions
    WHERE TRIM(discipline) <> ''
    ORDER BY LOWER(TRIM(discipline)), TRIM(discipline)
    ON CONFLICT (LOWER(name)) DO NOTHING
  `);
  await pool.query('ALTER TABLE questions ADD COLUMN IF NOT EXISTS views INT NOT NULL DEFAULT 0');
  await pool.query(
    `ALTER TABLE questions ADD COLUMN IF NOT EXISTS moderation_status TEXT NOT NULL DEFAULT 'approved'`
  );
  await pool.query(
    `ALTER TABLE answers ADD COLUMN IF NOT EXISTS moderation_status TEXT NOT NULL DEFAULT 'approved'`
  );
  await pool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id SERIAL PRIMARY KEY,
      body TEXT NOT NULL,
      question_id INT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      author_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      moderation_status TEXT NOT NULL DEFAULT 'approved',
      created_at TIMESTAMP DEFAULT now(),
      updated_at TIMESTAMP DEFAULT now()
    )
  `);
  await pool.query(
    'CREATE INDEX IF NOT EXISTS comments_question_idx ON comments (question_id, created_at)'
  );
  await pool.query(
    'CREATE INDEX IF NOT EXISTS comments_mod_idx ON comments (moderation_status)'
  );
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ai_requests (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL,
      target_id INT NOT NULL,
      verdict TEXT NOT NULL,
      reason TEXT,
      confidence REAL,
      created_at TIMESTAMPTZ DEFAULT now()
    )
  `);
  await pool.query('ALTER TABLE ai_requests ADD COLUMN IF NOT EXISTS manual_verdict TEXT');
  await pool.query(
    'ALTER TABLE ai_requests ADD COLUMN IF NOT EXISTS reviewed_by INT REFERENCES users(id) ON DELETE SET NULL'
  );
}

export default pool;
