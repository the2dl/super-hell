import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { onRequestGet, onRequestPost } from '../functions/api/scores.js';

function board(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const env = { SCORES: { prepare(query) {
    const stmt = db.prepare(query);
    return {
      bind: (...args) => ({ first: () => stmt.get(...args) }),
      all: () => ({ results: stmt.all() }),
    };
  } } };
  return {
    async top() { return (await onRequestGet({ env })).json(); },
    post(overrides = {}) {
      const body = JSON.stringify({ tag: 'DEMO', score: 270, hero: 'neo', level: '1-1', code: 'a'.repeat(32), ...overrides });
      const request = new Request('https://example.org/api/scores', {
        method: 'POST', body,
        headers: { Origin: 'https://example.org', 'Content-Type': 'application/json', 'Content-Length': String(body.length) },
      });
      return onRequestPost({ request, env });
    },
  };
}

test('only the first claimant can update an ID, including case variants', async t => {
  const { post, top } = board(t);
  const rival = { tag: 'demo', code: 'b'.repeat(32), score: 5000 };
  const claims = await Promise.all([post(), post(rival)]);
  assert.deepEqual(claims.map(r => r.status).sort(), [200, 409]);
  const firstWon = claims[0].ok;
  assert.equal((await post(firstWon ? rival : {})).status, 409);
  const owner = firstWon ? {} : rival;
  assert.equal((await post({ ...owner, score: 9000, hero: 'trinity', level: '2-1' })).status, 200);
  await post({ ...owner, score: 100 });
  assert.deepEqual(await top(), [{ tag: 'DEMO', score: 9000, hero: 'trinity', level: '2-1' }]);
});

test('reject invalid entries and return only the ten highest scores', async t => {
  const { post, top } = board(t);
  for (const bad of [{ tag: '' }, { tag: 'ABCDE' }, { tag: 'A2' }, { code: '' }, { score: -1 }, { score: 1.5 }, { hero: 'bot' }, { level: '9-9' }]) {
    assert.equal((await post(bad)).status, 400);
  }
  for (let i = 1; i <= 12; i++) await post({ tag: String.fromCharCode(64 + i), score: i });
  assert.deepEqual((await top()).map(r => r.score), [12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
});

test('the leaderboard accepts every World 2 level', async t => {
  const { post, top } = board(t);
  for (let i = 1; i <= 5; i++) {
    const level = '2-' + i;
    assert.equal((await post({ level, score: 1000 * i })).status, 200);
    assert.equal((await top())[0].level, level);
  }
});
