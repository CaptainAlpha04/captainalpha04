import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, route, snake } from './snake.mjs';

// A year that starts on a Wednesday.
const year = (level) => Array.from({ length: 367 }, (_, i) => ({ date: new Date(Date.UTC(2025, 11, 31) + i * 864e5).toISOString().slice(0, 10), level: level(i) }));
const patchy = year((i) => (i % 3 ? 0 : (i % 4) + 1)), busy = year(() => 4), empty = year(() => 0), odd = year((i) => ((i * 7919) % 11 < 4 ? (i % 4) + 1 : 0));

test('places days by week and weekday, starting on Sunday', () => {
  const cells = layout(patchy);
  assert.deepEqual(cells[0], { week: 0, day: 3, level: 1, month: 11 });
  assert.equal(cells[4].week, 1);
  assert.equal(cells[4].day, 0);
});

test('the route moves one square at a time, eats every active day and never crosses its own body', () => {
  for (const days of [patchy, busy, empty, odd]) {
    const cells = layout(days), weeks = Math.max(...cells.map((c) => c.week)) + 1, path = route(cells, weeks), been = new Set(path.map(String));
    for (let i = 1; i < path.length; i++) {
      assert.equal(Math.abs(path[i][0] - path[i - 1][0]) + Math.abs(path[i][1] - path[i - 1][1]), 1);
      assert.ok(!path.slice(Math.max(0, i - 12), i).some((p) => String(p) === String(path[i])), `crosses itself at step ${i}`);
    }
    for (const c of cells) if (c.level) assert.ok(been.has(`${c.week},${c.day}`));
  }
});

test('draws every version with every active day set to disappear', () => {
  const s = snake({ days: patchy, total: 1234 });
  assert.equal((s.match(/<animate attributeName="opacity"/g) ?? []).length, patchy.filter((d) => d.level).length);
  assert.match(s, /1,234 contributions/);
  for (const o of [{}, { narrow: true }, { still: 0.6 }, { narrow: true, still: 0.4 }]) for (const days of [patchy, busy, empty]) assert.ok(!/NaN|undefined/.test(snake({ days, total: 1, ...o })));
});
