import { Pool } from 'pg';

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  '';

const isLocalDb =
  connectionString.includes('localhost') ||
  connectionString.includes('127.0.0.1');

const globalForPg = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: connectionString || undefined,
    ssl: !isLocalDb && connectionString ? { rejectUnauthorized: false } : undefined,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPg.pgPool = pool;
}

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err.message);
});

export async function query(text: string, params?: any[]) {
  if (!connectionString) {
    throw new Error(
      'Database connection string is not configured. Set DATABASE_URL (or POSTGRES_URL) in Vercel Environment Variables and redeploy.'
    );
  }
  const res = await pool.query(text, params);
  return res;
}

export default pool;
