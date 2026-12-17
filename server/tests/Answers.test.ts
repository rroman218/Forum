// AI-модерація відповідей (поведінка за API.md).
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, setAi, ROMA } from './helpers';

describe('AI-модерація відповідей', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => { t = await setup(); });
  after(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  const answers = async () => (await t.call('GET', '/questions/1')).body.answers as { id: number }[];

  it('TC-22: нормальна відповідь схвалюється і видима під запитанням', async () => {
    const res = await t.call('POST', '/questions/1/answers', ROMA, { body: 'Рекурсія зупиняється на базовому випадку.' });
    assert.equal(res.status, 201);
    assert.equal(res.body.moderation.verdict, 'approved');
    assert.ok((await answers()).some((a) => a.id === res.body.id));
  });

  it('TC-23: відхилена відповідь: 422 з причиною, під запитанням її немає', async () => {
    setAi('rejected');
    const res = await t.call('POST', '/questions/1/answers', ROMA, { body: 'Купуй дипломні роботи дешево, пиши мені.' });
    assert.equal(res.status, 422);
    assert.ok(res.body.reason);
    assert.equal((await answers()).length, 1); // лише початкова відповідь зі schema.sql
  });

  it('TC-24: надто коротка відповідь: 400', async () => {
    assert.equal((await t.call('POST', '/questions/1/answers', ROMA, { body: 'коротко' })).status, 400);
  });
});
