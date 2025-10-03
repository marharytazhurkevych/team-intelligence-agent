import pkg from 'pg';
const { Pool, PoolClient } = pkg;
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  DB_HOST: z.string().optional(),
  DB_PORT: z.string().optional(),
  DB_NAME: z.string().optional(),
  DB_USER: z.string().optional(),
  DB_PASSWORD: z.string().optional(),
});

const env = envSchema.parse(process.env);

// Create connection pool
const pool = new Pool({
  connectionString: env.DATABASE_URL,
  host: env.DB_HOST,
  port: env.DB_PORT ? parseInt(env.DB_PORT) : 5432,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection
export async function testConnection(): Promise<boolean> {
  try {
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Execute query with error handling
export async function query<T = any>(
  text: string,
  params?: any[]
): Promise<T[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result.rows;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Execute transaction
export async function transaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Run migrations
export async function runMigrations(): Promise<void> {
  const client = await pool.connect();
  try {
    // Create migrations table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Check which migrations have been run
    const result = await client.query('SELECT filename FROM migrations');
    const executedMigrations = new Set(result.rows.map((row: any) => row.filename));

    // Run pending migrations
    const fs = require('fs');
    const path = require('path');
    const migrationsDir = path.join(__dirname, 'migrations');
    
    if (fs.existsSync(migrationsDir)) {
      const files = fs.readdirSync(migrationsDir)
        .filter((file: string) => file.endsWith('.sql'))
        .sort();

      for (const file of files) {
        if (!executedMigrations.has(file)) {
          console.log(`Running migration: ${file}`);
          const migrationSQL = fs.readFileSync(
            path.join(migrationsDir, file),
            'utf8'
          );
          await client.query(migrationSQL);
          await client.query(
            'INSERT INTO migrations (filename) VALUES ($1)',
            [file]
          );
        }
      }
    }
  } finally {
    client.release();
  }
}

export default pool;
