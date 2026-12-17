// Manual moderation: roles, queue, moderator decisions. AI is not called here.
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, TARAS, MODERATOR } from './helpers';

describe('Manual moderation', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => { t = await setup(); });
  after(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  const status = async (table: string, id: number) =>
    (await t.pool.query(`SELECT moderation_status FROM ${table} WHERE id = $1`, [id])).rows[0].moderation_status;

  it('TC-11: queue is unavailable without login (401) and for regular user (403)', async () => {
    assert.equal((await t.call('GET', '/moderation/queue')).status, 401);
    assert.equal((await t.call('GET', '/moderation/queue', TARAS)).status, 403);
  });

  it('TC-12: moderator sees queue with AI reason, approved items are excluded', async () => {
    const id = await t.seed('question', 'needs_review');
    const res = await t.call('GET', '/moderation/queue', MODERATOR);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map((i: { target_id: number }) => i.target_id), [id]);
    assert.equal(res.body[0].reason, 'Not sure');
  });

  it('TC-13: moderator approves: status changes, decision and reviewer are saved', async () => {
    const id = await t.seed('question', 'needs_review');
    const res = await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'approved' });
    assert.equal(res.status, 200);
    assert.equal(await status('questions', id), 'approved');
    const log = await t.pool.query(`SELECT manual_verdict, reviewed_by FROM ai_requests WHERE target_id = $1`, [id]);
    assert.equal(log.rows[0].manual_verdict, 'approved');
    assert.equal(log.rows[0].reviewed_by, MODERATOR);
    assert.equal((await t.call('GET', '/moderation/queue', MODERATOR)).body.length, 0);
  });

  it('TC-14: moderator rejects: question disappears from list', async () => {
    const id = await t.seed('question', 'needs_review');
    await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'rejected' });
    assert.equal(await status('questions', id), 'rejected');
    assert.ok(!(await t.call('GET', '/questions')).body.some((q: { id: number }) => q.id === id));
  });

  it('TC-15: regular user cannot make decisions (403), status does not change', async () => {
    const id = await t.seed('question', 'needs_review');
    const res = await t.call('PATCH', `/moderation/question/${id}`, TARAS, { verdict: 'approved' });
    assert.equal(res.status, 403);
    assert.equal(await status('questions', id), 'needs_review');
  });

  it('TC-16: invalid input: 400 for verdict, 404 for type and id', async () => {
    const id = await t.seed('question', 'needs_review');
    assert.equal((await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'maybe' })).status, 400);
    assert.equal((await t.call('PATCH', `/moderation/comment/${id}`, MODERATOR, { verdict: 'approved' })).status, 404);
    assert.equal((await t.call('PATCH', '/moderation/question/9999', MODERATOR, { verdict: 'approved' })).status, 404);
  });

  it('TC-17: AI error can be corrected: rejected item is restored by moderator', async () => {
    const id = await t.seed('question', 'rejected');
    const queue = await t.call('GET', '/moderation/queue?status=rejected', MODERATOR);
    assert.deepEqual(queue.body.map((i: { target_id: number }) => i.target_id), [id]);
    await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'approved' });
    assert.ok((await t.call('GET', '/questions')).body.some((q: { id: number }) => q.id === id));
  });

<<<<<<< HEAD
  it('TC-18: черга підтримує коментарі й відповіді з контекстом запитання', async () => {
    const id = await t.seed('comment', 'needs_review');
    let items = (await t.call('GET', '/moderation/queue', MODERATOR)).body;
    const item = items.find((entry: { target_id: number }) => entry.target_id === id);
    assert.equal(item.target_type, 'comment');
=======
  it('TC-18: queue includes answers (with question title), they can also be approved', async () => {
    const id = await t.seed('answer', 'needs_review');
    const item = (await t.call('GET', '/moderation/queue', MODERATOR)).body[0];
    assert.equal(item.target_type, 'answer');
>>>>>>> 76e28437929351ecf55bf8dda4d1ca76c2756448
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

  it('TC-19: badge: summary reflects human decision, returns null without checks', async () => {
    const id = await t.seed('question', 'needs_review');
    assert.equal((await t.call('GET', `/moderation/question/${id}`)).body.final_verdict, 'needs_review');
    await t.call('PATCH', `/moderation/question/${id}`, MODERATOR, { verdict: 'approved' });
    const badge = (await t.call('GET', `/moderation/question/${id}`)).body;
    assert.equal(badge.verdict, 'needs_review');
    assert.equal(badge.final_verdict, 'approved');
    assert.equal((await t.call('GET', '/moderation/question/1')).body, null);
  });

  it('TC-20: counters and moderator access', async () => {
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
