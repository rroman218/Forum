// Ручна модерація: ролі, черга, рішення модератора. AI тут не викликається.
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, TARAS, MODERATOR } from './helpers';

describe('Ручна модерація', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => { t = await setup(); });
  after(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  const status = async (table: string, id: number) =>
    (await t.pool.query(`SELECT moderation_status FROM ${table} WHERE id = $1`, [id])).rows[0].moderation_status;

  it('TC-11: черга недоступна без входу (401) і звичайному користувачу (403)', async () => {
    assert.equal((await t.call('GET', '/moderation/queue')).status, 401);
    assert.equal((await t.call('GET', '/moderation/queue', TARAS)).status, 403);
  });

  it('TC-12: модератор бачить чергу з причиною AI, схвалених там немає', async () => {
    const id = await t.seed('question', 'needs_review');
    const res = await t.call('GET', '/moderation/queue', MODERATOR);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map((i: { target_id: number }) => i.target_id), [id]);
    assert.equal(res.body[0].reason, 'Not sure');
  });

  it('TC-13: модератор схвалює: статус змінюється, рішення і автор рішення збережені', async () => {
    const id = await t.seed('question', 'needs_review');
    const res = await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'approved' });
    assert.equal(res.status, 200);
    assert.equal(await status('questions', id), 'approved');
    const log = await t.pool.query(`SELECT manual_verdict, reviewed_by FROM ai_requests WHERE target_id = $1`, [id]);
    assert.equal(log.rows[0].manual_verdict, 'approved');
    assert.equal(log.rows[0].reviewed_by, MODERATOR);
    assert.equal((await t.call('GET', '/moderation/queue', MODERATOR)).body.length, 0);
  });

  it('TC-14: модератор відхиляє: запитання зникає зі списку', async () => {
    const id = await t.seed('question', 'needs_review');
    await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'rejected' });
    assert.equal(await status('questions', id), 'rejected');
    assert.ok(!(await t.call('GET', '/questions')).body.some((q: { id: number }) => q.id === id));
  });

  it('TC-15: звичайний користувач не може приймати рішення (403), статус не змінюється', async () => {
    const id = await t.seed('question', 'needs_review');
    const res = await t.call('PATCH', `/moderation/question/${id}`, TARAS, { verdict: 'approved' });
    assert.equal(res.status, 403);
    assert.equal(await status('questions', id), 'needs_review');
  });

  it('TC-16: некоректні дані: 400 для verdict, 404 для типу та id', async () => {
    const id = await t.seed('question', 'needs_review');
    assert.equal((await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'maybe' })).status, 400);
    assert.equal((await t.call('PATCH', `/moderation/comment/${id}`, MODERATOR, { verdict: 'approved' })).status, 404);
    assert.equal((await t.call('PATCH', '/moderation/question/9999', MODERATOR, { verdict: 'approved' })).status, 404);
  });

  it('TC-17: помилку AI можна виправити: відхилене відновлюється модератором', async () => {
    const id = await t.seed('question', 'rejected');
    const queue = await t.call('GET', '/moderation/queue?status=rejected', MODERATOR);
    assert.deepEqual(queue.body.map((i: { target_id: number }) => i.target_id), [id]);
    await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'approved' });
    assert.ok((await t.call('GET', '/questions')).body.some((q: { id: number }) => q.id === id));
  });

  it('TC-18: черга підтримує коментарі й відповіді з контекстом запитання', async () => {
    const id = await t.seed('comment', 'needs_review');
    let items = (await t.call('GET', '/moderation/queue', MODERATOR)).body;
    const item = items.find((entry: { target_id: number }) => entry.target_id === id);
    assert.equal(item.target_type, 'comment');
    assert.equal(item.question_id, 1);
    await t.call('PATCH', `/moderation/comment/${id}`, MODERATOR, { verdict: 'approved' });
    assert.equal(await status('comments', id), 'approved');
    const question = await t.call('GET', '/questions/1');
    assert.ok(question.body.comments.some((comment: { id: number }) => comment.id === id));

    const id = await t.seed('answer', 'needs_review');
    items = (await t.call('GET', '/moderation/queue', MODERATOR)).body;
    const answer = items.find((entry: { target_id: number }) => entry.target_id === id);
    assert.equal(answer.target_type, 'answer');
    assert.equal(answer.question_id, 1);
    await t.call('PATCH', `/moderation/answer/${id}`, MODERATOR, { verdict: 'approved' });
    assert.equal(await status('answers', id), 'approved');
  });

  it('TC-19: бейдж: підсумок враховує рішення людини, без перевірок повертається null', async () => {
    const id = await t.seed('question', 'needs_review');
    assert.equal((await t.call('GET', `/moderation/question/${id}`)).body.final_verdict, 'needs_review');
    await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'approved' });
    const badge = (await t.call('GET', `/moderation/question/${id}`)).body;
    assert.equal(badge.verdict, 'needs_review');
    assert.equal(badge.final_verdict, 'approved');
    assert.equal((await t.call('GET', '/moderation/question/1')).body, null);
  });

  it('TC-20: лічильники та доступ модератора', async () => {
    await t.seed('question', 'needs_review');
    await t.seed('question', 'needs_review');
    await t.seed('question', 'rejected');
    const stats = (await t.call('GET', '/moderation/stats', MODERATOR)).body;
    assert.equal(stats.needs_review, 2);
    assert.equal(stats.rejected, 1);
    assert.equal((await t.call('GET', '/moderation/access', MODERATOR)).body.moderator, true);
    assert.equal((await t.call('GET', '/moderation/access', TARAS)).body.moderator, false);
  });
});