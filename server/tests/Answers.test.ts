// AI answer moderation (behavior per API.md).
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, setAi, ROMA } from './helpers';

describe('AI answer moderation', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => { t = await setup(); });
  after(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  const answers = async () => (await t.call('GET', '/questions/1')).body.answers as { id: number }[];

  it('TC-22: valid answer is approved and visible under the question', async () => {
    const res = await t.call('POST', '/questions/1/answers', ROMA, { body: 'Recursion stops at the base case.' });
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation.verdict, 'approved');
    assert.ok((await answers()).some((a) => a.id === res.body.id));
  });

  it('TC-23: rejected answer: 422 with reason, not listed under the question', async () => {
    setAi('rejected');
    const res = await t.call('POST', '/questions/1/answers', ROMA, { body: 'Buy cheap thesis papers, message me.' });
    assert.equal(res.status, 422);
    assert.ok(res.body.reason);
    assert.equal((await answers()).length, 1); // only the seed answer from schema.sql
  });

  it('TC-24: answer too short: 400', async () => {
    assert.equal((await t.call('POST', '/questions/1/answers', ROMA, { body: 'short' })).status, 400);
  });
});
