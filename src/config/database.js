const { Pool } = require('pg');
const { getDbConfig } = require('../../database/db-config');

const pool = new Pool(getDbConfig({
  max: 10,
  idleTimeoutMillis: 30000,
}));

pool.on('error', (err) => {
  console.error('Beklenmeyen PostgreSQL hatası:', err.message);
});

module.exports = { pool };
