require('dotenv').config();
const { Pool } = require('pg');
const { getDbConfig } = require('./db-config');

const pool = new Pool(getDbConfig());

async function migrate() {
  const fs = require('fs');
  const path = require('path');
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const seedUpdate = fs.readFileSync(path.join(__dirname, 'seed-update.sql'), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(739012)');
    await client.query(schema);
    await client.query(seedUpdate);
    console.log('Veritabanı şeması uygulandı.');
  } finally {
    await client.query('SELECT pg_advisory_unlock(739012)').catch(() => {});
    client.release();
  }
  await pool.end();
}

migrate().catch((err) => {
  console.error('Migration hatası:', err.message || err);
  process.exit(1);
});
