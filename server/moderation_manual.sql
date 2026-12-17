-- Ручна модерація: ролі та рішення модератора.
-- Безпечно виконувати повторно. Запускати ПІСЛЯ schema.sql.

ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';  -- user | moderator | admin

ALTER TABLE ai_requests ADD COLUMN IF NOT EXISTS manual_verdict TEXT;          -- approved | rejected
ALTER TABLE ai_requests ADD COLUMN IF NOT EXISTS reviewed_by INT REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS ai_requests_target_idx ON ai_requests (target_type, target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ai_requests_user_idx   ON ai_requests (user_id, created_at);
CREATE INDEX IF NOT EXISTS questions_mod_idx      ON questions (moderation_status);
CREATE INDEX IF NOT EXISTS answers_mod_idx        ON answers (moderation_status);
CREATE INDEX IF NOT EXISTS comments_mod_idx       ON comments (moderation_status);

-- тестовий модератор для розробки
UPDATE users SET role = 'moderator' WHERE email = 'khrystyna@test.com';