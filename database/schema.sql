CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart_items (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(64) NOT NULL,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(64) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cart_session ON cart_items(session_id);
CREATE INDEX IF NOT EXISTS idx_orders_session ON orders(session_id);

-- Mevcut tablolara yeni kolonlar (once ALTER, sonra index)
ALTER TABLE products ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'Genel';
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_emoji VARCHAR(10) DEFAULT '📦';

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

INSERT INTO products (name, description, price, stock, category, image_emoji)
SELECT v.name, v.description, v.price, v.stock, v.category, v.emoji
FROM (VALUES
    ('Kablosuz Kulaklık', 'Bluetooth 5.0, aktif gürültü engelleme, 30 saat pil', 899.99, 50, 'Ses & Müzik', '🎧'),
    ('Mekanik Klavye', 'RGB aydınlatma, Cherry MX Red switch, hot-swap', 1299.00, 30, 'Bilgisayar', '⌨️'),
    ('USB-C Hub', '7-in-1 adaptör, 4K HDMI, 100W PD şarj', 449.50, 100, 'Aksesuar', '🔌'),
    ('Laptop Stand', 'Alüminyum, 6 kademeli yükseklik, ergonomik', 299.00, 75, 'Aksesuar', '💻'),
    ('Webcam HD', '1080p 60fps, otomatik odak, dahili mikrofon', 649.00, 40, 'Bilgisayar', '📷'),
    ('Akıllı Saat', 'Nabız takibi, GPS, 7 gün pil ömrü', 1599.00, 25, 'Giyilebilir', '⌚'),
    ('Taşınabilir SSD 1TB', '1050 MB/s okuma, USB 3.2, şifreleme destekli', 2199.00, 60, 'Depolama', '💾'),
    ('Kablosuz Mouse', 'Ergonomic tasarım, 2.4GHz + Bluetooth çift mod', 549.00, 80, 'Bilgisayar', '🖱️'),
    ('Masa Lambası', 'LED, 5 renk modu, dokunmatik dimmer', 379.00, 45, 'Ofis', '💡'),
    ('Bluetooth Hoparlör', '360° ses, IPX7 su geçirmez, 24 saat pil', 799.00, 35, 'Ses & Müzik', '🔊')
) AS v(name, description, price, stock, category, emoji)
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);
