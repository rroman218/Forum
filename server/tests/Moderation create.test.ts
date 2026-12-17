// Automatic AI moderation on question creation and update (AI is mocked).
// This file keeps <= 10 requests passing the 10/min rate limit, hence a separate file.
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, setAi, getAiCalls, validQuestion, TARAS, ROMA } from './helpers';

describe('AI question moderation', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => { t = await setup(); });
  after(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  const inList = async (id: number) => (await t.call('GET', '/questions')).body.some((q: { id: number }) => q.id === id);

  it('TC-01: valid question is approved and result is saved', async () => {
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'approved');
    assert.equal(res.body.moderation.verdict, 'approved');
    assert.equal(getAiCalls(), 1);
    const saved = await t.pool.query(`SELECT verdict FROM ai_requests WHERE target_type = 'question' AND target_id = $1`, [res.body.id]);
    assert.equal(saved.rows[0].verdict, 'approved');
    assert.ok(await inList(res.body.id));
  });

  it('TC-02: advertising is rejected (422 with reason) and excluded from list', async () => {
    setAi('rejected');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 422);
    assert.match(res.body.reason, /Advertising/);
    const row = await t.pool.query(`SELECT id, moderation_status FROM questions WHERE id > 3`);
    assert.equal(row.rows[0].moderation_status, 'rejected');
    assert.ok(!(await inList(row.rows[0].id)));
  });

  it('TC-03: ambiguous case goes to manual review but stays visible', async () => {
    setAi('needs_review');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
    assert.ok(await inList(res.body.id));
  });

  it('TC-04: AI unavailable (403): question is not lost, status is needs_review', async () => {
    setAi('down');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
  });

  it('TC-05: AI returns non-JSON: fallback to needs_review', async () => {
    setAi('garbage');
    const res = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
  });

  it('TC-06: editing own question triggers re-moderation', async () => {
    const res = await t.call('PUT', '/questions/1', TARAS, { title: 'How does recursion work in Python? (updated)' });
    assert.equal(res.status, 200);
    assert.equal(res.body.moderation.verdict, 'approved');
    assert.equal(getAiCalls(), 1);
  });

  it('TC-07: cannot edit someone else\'s question (403), AI is not called', async () => {
    const res = await t.call('PUT', '/questions/1', ROMA, { title: 'Attempt to edit another user question' });
    assert.equal(res.status, 403);
    assert.equal(getAiCalls(), 0);
  });

  it('TC-08: invalid data: 400 without calling AI', async () => {
    const res = await t.call('POST', '/questions', TARAS, { ...validQuestion, title: 'short' });
    assert.equal(res.status, 400);
    assert.equal(getAiCalls(), 0);
  });

  it('TC-09: missing token: 401 without calling AI', async () => {
    const res = await t.call('POST', '/questions', undefined, validQuestion);
    assert.equal(res.status, 401);
    assert.equal(getAiCalls(), 0);
  });

  it('TC-10: daily AI limit reached: AI is not called, question goes to review', async () => {
    await t.pool.query(`INSERT INTO ai_requests (user_id, target_type, target_id, verdict) SELECT $1, 'question', 1, 'approved' FROM generate_series(1, 20)`, [ROMA]);
    const res = await t.call('POST', '/questions', ROMA, validQuestion);
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation_status, 'needs_review');
    assert.equal(getAiCalls(), 0);
  });
});
