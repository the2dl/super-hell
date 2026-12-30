import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const Level = runInNewContext(readFileSync(new URL('../js/level.js', import.meta.url), 'utf8') + '\nLevel');

test('ten selectable levels have usable checkpoints, enemies and exits', () => {
  const ids = Array.from(Level.LEVELS, l => l.id);
  assert.deepEqual(ids, ['1-1', '1-2', '1-3', '1-4', '1-5', '2-1', '2-2', '2-3', '2-4', '2-5']);
  for (const i of ids.keys()) {
    const l = Level.build(i);
    assert.ok(l.totalLogs >= 15, l.id);
    for (const f of l.foes) assert.ok(Level.FOES[f.type], f.type);
    for (const x of [5, l.CHECK, l.BED]) {
      assert.ok(l.solid[x][1], l.id + ' floor at ' + x);
      assert.equal(l.solid[x][2], null, l.id + ' clear at ' + x);
    }
    const finish = l.boss?.button ?? l.POLE;
    assert.ok(l.CHECK < finish && finish < l.BED && l.BED < l.W, l.id);
  }
});

test('each dial-up gap has reconnecting platforms within jumping distance', () => {
  const l = Level.build(6);
  assert.equal(l.pits.length, 4);
  for (const [a, b] of l.pits) {
    const links = l.lifts.filter(f => f.link && f.x0 >= a && f.x0 <= b);
    assert.ok(links.length >= 2);
    let edge = a;
    for (const f of links) {
      assert.ok(f.x0 - edge <= 4);
      edge = f.x0 + f.w;
    }
    assert.ok(b + 1 - edge <= 4);
  }
});

test('the final bridge leads to the End Task button on solid ground', () => {
  const l = Level.build(9);
  assert.ok(l.boss.office);
  assert.ok(l.boss.wake < l.boss.from && l.boss.to < l.boss.button);
  for (let x = l.boss.from; x <= l.boss.to; x++) assert.equal(l.solid[x][1], null);
  assert.ok(l.solid[l.boss.button][1]);
});

test('uplink captures use the level ID and World 2 keeps its aliases', () => {
  for (const l of Level.LEVELS) {
    if (!l.boss) assert.equal(l.apt.name, 'APT ' + l.id);
  }
  assert.deepEqual(Array.from(Level.LEVELS.slice(5, 9), l => l.apt.alias),
    ['xX_Gh0st_Xx', 'The Line Tap', 'The List Owner', 'The Forced Restart']);
  assert.equal(Level.build(9).apt.name, 'AutoSave');
});
