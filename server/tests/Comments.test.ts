import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, setAi, ROMA, MODERATOR } from './helpers';

describe('Коментарі до запитань', () => {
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

  it('зберігає схвалений коментар у базі та повертає його під запитанням', async () => {
    const created = await t.call('POST', '/questions/1/comments', ROMA, {
      body: 'Дякую за запитання!',
    });

    assert.equal(created.status, 201);
    assert.equal(created.body.moderation_status, 'approved');

    const stored = await t.pool.query(
      'SELECT body, author_id, question_id FROM comments WHERE id = $1',
      [created.body.id]
    );
    assert.equal(stored.rows[0].body, 'Дякую за запитання!');
    assert.equal(stored.rows[0].author_id, ROMA);
    assert.equal(stored.rows[0].question_id, 1);

    const question = await t.call('GET', '/questions/1');
    assert.equal(question.body.comments_count, 1);
    assert.equal(question.body.comments[0].id, created.body.id);
  });

  it('відхиляє короткий коментар, а відхилений ШІ передає модератору', async () => {
    const invalid = await t.call('POST', '/questions/1/comments', ROMA, { body: 'x' });
    assert.equal(invalid.status, 400);

    setAi('needs_review');
    const submitted = await t.call('POST', '/questions/1/comments', ROMA, {
      body: 'Купуй дипломні роботи дешево.',
    });
    assert.equal(submitted.status, 201);
    assert.equal(submitted.body.moderation_status, 'needs_review');

    const question = await t.call('GET', '/questions/1');
    assert.equal(question.body.comments_count, 0);
    assert.equal(question.body.comments.length, 0);

    const queue = await t.call('GET', '/moderation/queue', MODERATOR);
    assert.ok(queue.body.some((item: { target_type: string; target_id: number }) =>
      item.target_type === 'comment' && item.target_id === submitted.body.id
    ));

    setAi('rejected');
    const offensive = await t.call('POST', '/questions/1/comments', ROMA, {
      body: 'Ти дурний і нічого не розумієш.',
    });
    assert.equal(offensive.status, 422);

    const afterRejection = await t.call('GET', '/questions/1');
    assert.equal(afterRejection.body.comments_count, 0);
    assert.equal(afterRejection.body.comments.length, 0);
  });
});
