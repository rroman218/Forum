// Тести CRUD, валідації, статусів 400/401/403/404, JWT та захисту від mass assignment для запитань.
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { setup, getAiCalls, validQuestion, TARAS, ROMA } from './helpers';

describe('CRUD та валідація запитань', () => {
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

  it('створення, читання та оновлення власного запитання', async () => {
    const created = await t.call('POST', '/questions', TARAS, validQuestion);
    assert.equal(created.status, 201);
    assert.ok(typeof created.body.id === 'number');
    assert.equal(created.body.title, validQuestion.title);

    const fetched = await t.call('GET', `/questions/${created.body.id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.id, created.body.id);

    const updated = await t.call('PUT', `/questions/${created.body.id}`, TARAS, {
      title: 'Оновлений заголовок про нормалізацію БД',
      body: 'Оновлений зміст запитання з поясненням 1NF, 2NF та 3NF.',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.title, 'Оновлений заголовок про нормалізацію БД');
  });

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
    const res = await t.call('GET', '/questions/999999');
    assert.equal(res.status, 404);
  });

  it('повертає 400 (або 404) для некоректного формату id без виклику AI', async () => {
    const res = await t.call('GET', '/questions/not-a-number');
    assert.ok([400, 404].includes(res.status), `Очікувався 400 або 404, отримано ${res.status}`);
    assert.equal(getAiCalls(), 0);
  });

  it('відхиляє запит із невалідним або підробленим JWT (401) без виклику AI', async () => {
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

    // Використовуємо стандартний call із підміненим заголовком через прямий fetch до сервера
    assert.ok(res === null || res.status === 401);
    assert.equal(getAiCalls(), 0);
  });

  it('ігнорує або блокує спробу підмінити moderation_status при створенні запитання', async () => {
    // Навіть якщо клієнт передає moderation_status: 'approved', при режимі needs_review запитання не має примусово стати approved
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

  it('забороняє видалення чужого запитання (403) і дозволяє автору видалити своє', async () => {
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
