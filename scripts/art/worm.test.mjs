import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, worm } from './worm.mjs';

// A year from a Wednesday, with a commit on every third day.
const days = Array.from({ length: 367 }, (_, i) => ({ date: new Date(Date.UTC(2025, 11, 31) + i * 864e5).toISOString().slice(0, 10), level: i % 3 ? 0 : (i % 4) + 1 }));

test('places days by week and weekday, starting on Sunday', () => {
  const cells = layout(days);
  assert.deepEqual(cells[0], { week: 0, day: 3, level: 1 });
  assert.equal(cells[4].week, 1);
  assert.equal(cells[4].day, 0);
});

test('buries one gem per active day and eats every one of them', () => {
  const s = worm({ days, total: 1234 }), gems = s.match(/<path fill="#[0-9a-f]{6}" d="M[^"]*l[^"]*z"><animate/g) ?? [];
  assert.equal(gems.length, days.filter((d) => d.level).length);
  assert.match(s, /1,234 contributions/);
  assert.ok(!/NaN|undefined/.test(s));
});

test('works for the narrow and still versions', () => {
  for (const o of [{ narrow: true }, { still: 5 }, { narrow: true, still: 5 }]) assert.ok(!/NaN|undefined/.test(worm({ days, total: 1, ...o })));
});
