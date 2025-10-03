import { z } from 'zod';

const envSchema = z.object({
  REDDIT_CLIENT_ID: z.string(),
  REDDIT_CLIENT_SECRET: z.string(),
  REDDIT_USER_AGENT: z.string().default('reputation-guardian/0.1 by script')
});

const parsed = envSchema.safeParse(process.env);

export type RedditPost = {
  id: string;
  title: string;
  url: string;
  createdUtc: number;
  subreddit: string;
};

export async function searchReddit(query: string): Promise<RedditPost[]> {
  if (!parsed.success) {
    throw new Error('Reddit credentials not set');
  }
  const { REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USER_AGENT } = parsed.data;
  const tokenRes = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${REDDIT_CLIENT_ID}:${REDDIT_CLIENT_SECRET}`).toString('base64'),
      'User-Agent': REDDIT_USER_AGENT,
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' })
  });
  if (!tokenRes.ok) throw new Error('Failed to get Reddit token');
  const tokenJson = await tokenRes.json();
  const accessToken = tokenJson.access_token as string;

  const url = new URL('https://oauth.reddit.com/search');
  url.searchParams.set('q', query);
  url.searchParams.set('sort', 'new');
  url.searchParams.set('limit', '10');

  const res = await fetch(url.toString(), {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'User-Agent': REDDIT_USER_AGENT,
    }
  });
  if (!res.ok) throw new Error('Reddit search failed');
  const json = await res.json();
  const children = (json.data?.children || []) as Array<any>;
  return children.map((c) => ({
    id: c.data.id,
    title: c.data.title,
    url: `https://reddit.com${c.data.permalink}`,
    createdUtc: c.data.created_utc,
    subreddit: c.data.subreddit,
  }));
}
