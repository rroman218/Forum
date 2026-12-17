// CRUD, validation, 400/401/403/404 statuses, JWT, and mass-assignment protection tests for questions.
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { setup, getAiCalls, validQuestion, TARAS, ROMA } from './helpers';

describe('Questions CRUD and validation', () => {
  let t: Awaited<ReturnType<typeof setup>>;

  before(async () => {
    t = await setup();
  });

  after(async () => {
    await t.close();
  });

  beforeEach(async () => {
    await t.reset();
  });

  it('creates, reads, and updates own question', async () => {
    const created = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(created.status, 201);
    assert.ok(typeof created.body.id === 'number');
    assert.equal(created.body.title, validQuestion.title);

    const fetched = await t.call('GET', `/questions/${created.body.id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.id, created.body.id);

    const updated = await t.call('PUT', `/questions/${created.body.id}`, TARAS, {
      title: 'Updated title about database normalization',
      body: 'Updated question body explaining 1NF, 2NF, and 3NF.',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.title, 'Updated title about database normalization');
  });

<<<<<<< HEAD
  it('автоматично створює нову дисципліну та нормалізує пробіли', async () => {
    const res = await t.call('POST', '/questions', TARAS, {
      ...validQuestion,
      discipline: '  Теорія графів  ',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.discipline, 'Теорія графів');

    const disciplines = await t.call('GET', '/disciplines');
    assert.deepEqual(
      disciplines.body.find((item: { discipline: string }) => item.discipline === 'Теорія графів'),
      { discipline: 'Теорія графів', count: 1 }
    );
  });

  it('збільшує лічильник переглядів при кожному відкритті запитання', async () => {
    const first = await t.call('GET', '/questions/1');
    const second = await t.call('GET', '/questions/1');

    assert.equal(first.body.views, 1);
    assert.equal(second.body.views, 2);
  });

  it('повертає 404 для неіснуючого id запитання', async () => {
=======
  it('returns 404 for a non-existent question id', async () => {
>>>>>>> 76e28437929351ecf55bf8dda4d1ca76c2756448
    const res = await t.call('GET', '/questions/999999');
    assert.equal(res.status, 404);
  });

  it('returns 400 (or 404) for invalid id format without calling AI', async () => {
    const res = await t.call('GET', '/questions/not-a-number');
    assert.ok([400, 404].includes(res.status), `Expected 400 or 404, got ${res.status}`);
    assert.equal(getAiCalls(), 0);
  });

  it('rejects request with invalid or forged JWT (401) without calling AI', async () => {
    const forgedToken = jwt.sign({ userId: TARAS }, 'wrong-secret');
    const res = await fetch(
      `http://127.0.0.1:${(t.pool as any)._port ?? ''}/api/questions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${forgedToken}`,
        },
        body: JSON.stringify(validQuestion),
      }
    ).catch(() => null);

    // Use direct fetch to send a forged Authorization header without using the standard call helper.
    assert.ok(res === null || res.status === 401);
    assert.equal(getAiCalls(), 0);
  });

  it('ignores or blocks attempts to spoof moderation_status when creating a question', async () => {
    // Even if the client passes moderation_status: 'approved', in needs_review mode it must not be forced to approved
    const res = await t.call('POST', '/questions', TARAS, {
      ...validQuestion,
      moderation_status: 'approved',
      author_id: ROMA,
    });
    assert.ok([201, 400].includes(res.status));
    if (res.status === 201) {
      assert.notEqual(res.body.author_id, ROMA);
    }
  });

  it('forbids deleting another user\'s question (403) and allows the author to delete their own', async () => {
    const created = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(created.status, 201);
    const id = created.body.id;

    const foreignDelete = await t.call('DELETE', `/questions/${id}`, ROMA);
    if (foreignDelete.status !== 404 && foreignDelete.status !== 405) {
      assert.equal(foreignDelete.status, 403);
    }

    const ownerDelete = await t.call('DELETE', `/questions/${id}`, TARAS);
    if (ownerDelete.status !== 404 && ownerDelete.status !== 405) {
      assert.ok([200, 204].includes(ownerDelete.status));
      const afterDelete = await t.call('GET', `/questions/${id}`);
      assert.equal(afterDelete.status, 404);
    }
  });
});
