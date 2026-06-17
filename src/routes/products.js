const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search, category, sort = 'id' } = req.query;
    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`);
    }
    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    const sortMap = {
      id: 'id ASC',
      price_asc: 'price ASC',
      price_desc: 'price DESC',
      name: 'name ASC',
    };
    const orderBy = sortMap[sort] || sortMap.id;
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT id, name, description, price, stock, category, image_emoji
       FROM products ${where} ORDER BY ${orderBy}`,
      params
    );

    const categories = await pool.query(
      'SELECT DISTINCT category FROM products ORDER BY category'
    );

    res.json({
      products: rows,
      categories: categories.rows.map((r) => r.category),
      total: rows.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name, description, price, stock, category, image_emoji
       FROM products WHERE id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: { message: 'Ürün bulunamadı' } });
    }
    res.json({ product: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
