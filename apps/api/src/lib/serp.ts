import { z } from 'zod';

const envSchema = z.object({ SERPAPI_API_KEY: z.string() });
const env = envSchema.safeParse(process.env);

export type SerpResult = {
  query: string;
  results: Array<{ title: string; link: string; snippet?: string }>;
};

export async function searchSerp(query: string): Promise<SerpResult> {
  if (!env.success) {
    throw new Error('SERPAPI_API_KEY not set');
  }
  const apiKey = env.data.SERPAPI_API_KEY;
  const url = new URL('https://serpapi.com/search.json');
  url.searchParams.set('engine', 'google');
  url.searchParams.set('q', query);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('hl', 'uk');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`SerpAPI error: ${res.status}`);
  }
  const json = await res.json();
  const organic = (json.organic_results || []) as Array<any>;
  return {
    query,
    results: organic.slice(0, 10).map((r) => ({
      title: r.title,
      link: r.link,
      snippet: r.snippet,
    })),
  };
}
