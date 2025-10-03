import fastify from 'fastify';
import dotenv from 'dotenv';
import { z } from 'zod';
import ingestRoutes from './routes/ingest';
import teamRoutes from './routes/teams';
import qaRoutes from './routes/qa';
import learningRoutes from './routes/learning';
import memoryRoutes from './routes/memory';
import { testConnection, runMigrations } from './database/connection';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('8080'),
  DATABASE_URL: z.string().url(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Print errors and exit early to avoid undefined behavior
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

const app = fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok' }));

// Register routes
app.register(ingestRoutes, { prefix: '/api/v1' });
app.register(teamRoutes, { prefix: '/api/v1' });
app.register(qaRoutes, { prefix: '/api/v1' });
app.register(learningRoutes, { prefix: '/api/v1' });
app.register(memoryRoutes, { prefix: '/api/v1' });

const start = async () => {
  try {
    // Test database connection
    const dbConnected = await testConnection();
    if (!dbConnected) {
      app.log.error('Failed to connect to database');
      process.exit(1);
    }
    app.log.info('Database connected successfully');

    // Run migrations
    await runMigrations();
    app.log.info('Database migrations completed');

    await app.listen({ port: Number(env.PORT), host: '0.0.0.0' });
    app.log.info(`API listening on :${env.PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
