// Автоматична AI-модерація при створенні та редагуванні запитань (AI підмінено).
// У цьому файлі не більше 10 запитів, що проходять через ліміт 10/хв, тому окремий файл.
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, setAi, getAiCalls, validQuestion, TARAS, ROMA } from './helpers';

describe('AI-модерація запитань', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => { t = await setup(); });
  after(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  const inList = async (id: number) => (await t.call('GET', '/questions')).body.some((q: { id: number }) => q.id === id);

  it('TC-01: нормальне запитання схвалюється, результат зберігається', async () => {
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'approved');
    assert.equal(res.body.moderation.verdict, 'approved');
    assert.equal(getAiCalls(), 1);
    const saved = await t.pool.query(`SELECT verdict FROM ai_requests WHERE target_type = 'question' AND target_id = $1`, [res.body.id]);
    assert.equal(saved.rows[0].verdict, 'approved');
    assert.ok(await inList(res.body.id));
  });

  it('TC-02: реклама відхиляється (422 з причиною) і не потрапляє в список', async () => {
    setAi('rejected');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 422);
    assert.match(res.body.reason, /Advertising/);
    const row = await t.pool.query(`SELECT id, moderation_status FROM questions WHERE id > 3`);
    assert.equal(row.rows[0].moderation_status, 'rejected');
    assert.ok(!(await inList(row.rows[0].id)));
  });

  it('TC-03: сумнівний випадок іде на ручну перевірку, але видимий', async () => {
    setAi('needs_review');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
    assert.ok(await inList(res.body.id));
  });

  it('TC-04: AI недоступний (403): запитання не губиться, статус needs_review', async () => {
    setAi('down');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
  });

  it('TC-05: AI повернув не JSON: fallback на needs_review', async () => {
    setAi('garbage');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
  });

  it('TC-06: редагування власного запитання запускає повторну модерацію', async () => {
    const res = await t.call('PUT', '/questions/1', TARAS, { title: 'Як працює рекурсія у Python? (оновлено)' });
    assert.equal(res.status, 200);
    assert.equal(res.body.moderation.verdict, 'approved');
    assert.equal(getAiCalls(), 1);
  });

  it('TC-07: чуже запитання редагувати не можна (403), AI не викликається', async () => {
    const res = await t.call('PUT', '/questions/1', ROMA, { title: 'Спроба змінити чуже запитання' });
    assert.equal(res.status, 403);
    assert.equal(getAiCalls(), 0);
  });

  it('TC-08: некоректні дані: 400 без виклику AI', async () => {
    const res = await t.call('POST', '/questions', TARAS, { ...validQuestion, title: 'коротко' });
    assert.equal(res.status, 400);
    assert.equal(getAiCalls(), 0);
  });

  it('TC-09: без токена: 401 без виклику AI', async () => {
    const res = await t.call('POST', '/questions', undefined, validQuestion);
    assert.equal(res.status, 401);
    assert.equal(getAiCalls(), 0);
  });

  it('TC-10: денний ліміт AI вичерпано: AI не викликається, запитання на перевірку', async () => {
    await t.pool.query(`INSERT INTO ai_requests (user_id, target_type, target_id, verdict) SELECT $1, 'question', 1, 'approved' FROM generate_series(1, 20)`, [ROMA]);
    const res = await t.call('POST', '/questions', ROMA, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
    assert.equal(getAiCalls(), 0);
  });
});