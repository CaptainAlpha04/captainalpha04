import test from 'node:test';
import assert from 'node:assert/strict';
import { parseContributionDays, parseTotalContributions } from './parse-contributions.mjs';

const HEADER_FIXTURE = `
    <h2 tabindex="-1" id="js-contribution-activity-description" class="f4 text-normal mb-2">
      1,129
      contributions
        in the last year
    </h2>
`;

test('parseTotalContributions reads the comma-formatted count from the header', () => {
  assert.equal(parseTotalContributions(HEADER_FIXTURE), 1129);
});

test('parseTotalContributions throws a clear error when the header is missing', () => {
  assert.throws(() => parseTotalContributions('<html></html>'), /Could not find total contributions/);
});

test('parseContributionDays reads dates and levels, oldest first', () => {
  const cell = (i) => `<td data-ix="${i}" data-date="${new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10)}" id="x" data-level="${i % 5}" role="gridcell"></td>`;
  const days = parseContributionDays(Array.from({ length: 365 }, (_, i) => cell(364 - i)).join('\n'));
  assert.deepEqual(days[1], { date: '2026-01-02', level: 1 });
  assert.equal(days.length, 365);
});

test('parseContributionDays refuses a page without a full year', () => {
  assert.throws(() => parseContributionDays('<html></html>'), /found 0/);
});
