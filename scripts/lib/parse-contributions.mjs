export function parseTotalContributions(html) {
  const match = html.match(
    /id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s*contributions/
  );
  if (!match) {
    throw new Error('Could not find total contributions count in contributions page HTML');
  }
  return Number(match[1].replace(/,/g, ''));
}

// Every day in the calendar with its level, 0 (none) to 4 (busiest), oldest first.
export function parseContributionDays(html) {
  const days = [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*?data-level="([0-4])"/g)].map(([, date, level]) => ({ date, level: Number(level) }));
  if (days.length < 300) throw new Error(`Expected a year of days in the contributions page, found ${days.length}`);
  return days.sort((a, b) => (a.date < b.date ? -1 : 1));
}
