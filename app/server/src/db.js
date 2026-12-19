const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'hotel',
  // RDS for PostgreSQL forces TLS; the RDS CA is not bundled in the container,
  // so we encrypt without pinning the CA in this prototype.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

async function migrate() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM hotels');
  if (rows[0].n === 0) {
    await pool.query(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));
  }
}

module.exports = { pool, migrate };
