// Обмеження кількості AI-перевірок: не більше 10 запитів на хвилину (розділ 8 ТЗ).
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setup, validQuestion, TARAS } from './helpers';

describe('Ліміт запитів', () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => { t = await setup(); });
  after(async () => { await t.close(); });
  beforeEach(async () => { await t.reset(); });

  it('TC-21: 11-й запит за хвилину отримує 429', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await t.call('POST', '/questions', TARAS, validQuestion)).status);
    assert.deepEqual(statuses.slice(0, 10), Array(10).fill(201));
    assert.equal(statuses[10], 429);
  });
});
