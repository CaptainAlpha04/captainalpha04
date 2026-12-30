// Runs every day: draws the worm over the last year of contributions, for wide and narrow screens.
import { mkdir, writeFile } from 'node:fs/promises';
import { worm } from './art/worm.mjs';
import { fetchContributionsHtml } from './lib/github-data.mjs';
import { parseContributionDays, parseTotalContributions } from './lib/parse-contributions.mjs';

const USERNAME = 'CaptainAlpha04';
const OUT = 'dist';

try {
  const html = await fetchContributionsHtml(USERNAME);
  const data = { days: parseContributionDays(html), total: parseTotalContributions(html) };
  const files = {
    'worm.svg': worm(data), 'worm-narrow.svg': worm({ ...data, narrow: true }),
    'worm-still.svg': worm({ ...data, still: 5.2 }), 'worm-narrow-still.svg': worm({ ...data, narrow: true, still: 3.4 }),
  };
  await mkdir(OUT, { recursive: true });
  await Promise.all(Object.entries(files).map(([name, s]) => writeFile(`${OUT}/${name}`, s, 'utf8')));
  console.log(`Drew the worm over ${data.days.length} days and ${data.total} contributions`);
} catch (err) {
  // Fail before anything is written, so the last good picture stays up.
  console.error('Drawing the worm failed:', err.message);
  process.exit(1);
}
