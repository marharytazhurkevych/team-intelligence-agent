import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import brands from '../config/brands.json';
import { searchSerp } from '../lib/serp';
import { searchReddit } from '../lib/reddit';

const bodySchema = z.object({
  brand: z.string().optional(),
  sources: z.array(z.enum(['serp','reddit'])).default(['serp','reddit'])
});

type BrandConfig = typeof brands.brands[number];

export default async function routes(app: FastifyInstance) {
  app.post('/ingest', async (req, reply) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }
    const { brand, sources } = parsed.data;

    const selected: BrandConfig[] = brand
      ? brands.brands.filter(b => b.name.toLowerCase() === brand.toLowerCase())
      : brands.brands;

    if (selected.length === 0) {
      return reply.code(404).send({ error: 'Brand not found' });
    }

    const tasks = [] as Array<Promise<any>>;

    for (const b of selected) {
      if (sources.includes('serp')) {
        for (const q of b.serpQueries) {
          tasks.push(searchSerp(q).then(r => ({ type: 'serp', brand: b.name, data: r })));
        }
      }
      if (sources.includes('reddit')) {
        tasks.push(searchReddit(b.name).then(r => ({ type: 'reddit', brand: b.name, data: r })));
      }
    }

    const results = await Promise.allSettled(tasks);

    const ok = results.filter(r => r.status === 'fulfilled').map((r:any) => r.value);
    const failed = results.filter(r => r.status === 'rejected').map((r:any) => String(r.reason));

    return { ok, failed };
  });
}
