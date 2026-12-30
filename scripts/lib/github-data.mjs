const USER_AGENT = 'captainalpha04-profile';

export async function fetchContributionsHtml(username) {
  const res = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch contributions page: ${res.status} ${res.statusText}`);
  }
  return res.text();
}
