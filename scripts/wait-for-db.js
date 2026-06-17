require('dotenv').config();
const { Pool } = require('pg');
const { getDbConfig } = require('../database/db-config');

const MAX_RETRIES = 30;
const RETRY_DELAY_MS = 2000;

async function waitForDb() {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const pool = new Pool(getDbConfig({ connectionTimeoutMillis: 5000 }));

    try {
      await pool.query('SELECT 1');
      await pool.end();
      console.log(`Veritabanı hazır (${attempt}. deneme)`);
      return;
    } catch (err) {
      await pool.end().catch(() => {});
      console.log(`DB bekleniyor... (${attempt}/${MAX_RETRIES}) - ${err.message || 'bağlantı yok'}`);
      if (attempt === MAX_RETRIES) {
        throw new Error('Veritabanına bağlanılamadı.');
      }
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    }
  }
}

waitForDb().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
