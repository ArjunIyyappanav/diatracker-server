const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function main() {
  const databaseUrl =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING;
  if (!databaseUrl) {
    console.error('Error: DATABASE_URL (or POSTGRES_URL) is not set in .env or environment variables.');
    process.exit(1);
  }

  const isLocal = databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
  const sqlPath = path.join(__dirname, '..', 'setup-database.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  try {
    await pool.query(sql);
    console.log('✅ Initialized all DiaTracker tables (users, reports, and wearable sync tables) successfully.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Database setup failed:', err.message);
  process.exit(1);
});
