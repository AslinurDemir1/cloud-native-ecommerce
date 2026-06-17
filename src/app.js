require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { pool } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const productsRouter = require('./routes/products');
const cartRouter = require('./routes/cart');
const ordersRouter = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const INSTANCE_ID = process.env.INSTANCE_ID || `local-${process.pid}`;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'healthy',
      instance: INSTANCE_ID,
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'unhealthy',
      instance: INSTANCE_ID,
      error: 'Database connection failed',
    });
  }
});

app.get('/api/info', (req, res) => {
  res.json({
    service: 'cloud-native-ecommerce',
    instance: INSTANCE_ID,
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime(),
  });
});

app.use('/api/products', productsRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', ordersRouter);

app.use(errorHandler);

app.listen(PORT, HOST, () => {
  console.log(`E-ticaret API [${INSTANCE_ID}] → http://${HOST}:${PORT}`);
});
