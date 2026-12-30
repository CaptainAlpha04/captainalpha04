// Runs every day: draws the snake over the last year of contributions, for wide and narrow screens.
import { mkdir, writeFile } from 'node:fs/promises';
import { snake } from './art/snake.mjs';
import { fetchContributionsHtml } from './lib/github-data.mjs';
import { parseContributionDays, parseTotalContributions } from './lib/parse-contributions.mjs';

const USERNAME = 'CaptainAlpha04';
const OUT = 'dist';

try {
  const html = await fetchContributionsHtml(USERNAME);
  const data = { days: parseContributionDays(html), total: parseTotalContributions(html) };
  const files = {
    'snake.svg': snake(data), 'snake-narrow.svg': snake({ ...data, narrow: true }),
    'snake-still.svg': snake({ ...data, still: 0.62 }), 'snake-narrow-still.svg': snake({ ...data, narrow: true, still: 0.45 }),
  };
  await mkdir(OUT, { recursive: true });
  await Promise.all(Object.entries(files).map(([name, s]) => writeFile(`${OUT}/${name}`, s, 'utf8')));
  console.log(`Drew the snake over ${data.days.length} days and ${data.total} contributions`);
} catch (err) {
  // Fail before anything is written, so the last good picture stays up.
  console.error('Drawing the snake failed:', err.message);
  process.exit(1);
}
