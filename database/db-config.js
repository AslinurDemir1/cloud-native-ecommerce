function getDbConfig(overrides = {}) {
  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'ecommerce',
    user: process.env.DB_USER || 'ecommerce',
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    ...overrides,
  };
}

module.exports = { getDbConfig };
