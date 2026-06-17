-- Mevcut veritabanina yeni urunler ve kolonlar ekle
ALTER TABLE products ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'Genel';
ALTER TABLE products ADD COLUMN IF NOT EXISTS image_emoji VARCHAR(10) DEFAULT '📦';

UPDATE products SET category = 'Ses & Müzik', image_emoji = '🎧' WHERE name = 'Kablosuz Kulaklık';
UPDATE products SET category = 'Bilgisayar', image_emoji = '⌨️' WHERE name = 'Mekanik Klavye';
UPDATE products SET category = 'Aksesuar', image_emoji = '🔌' WHERE name = 'USB-C Hub';
UPDATE products SET category = 'Aksesuar', image_emoji = '💻' WHERE name = 'Laptop Stand';
UPDATE products SET category = 'Bilgisayar', image_emoji = '📷' WHERE name = 'Webcam HD';

INSERT INTO products (name, description, price, stock, category, image_emoji)
SELECT v.name, v.description, v.price, v.stock, v.category, v.emoji
FROM (VALUES
    ('Akıllı Saat', 'Nabız takibi, GPS, 7 gün pil ömrü', 1599.00, 25, 'Giyilebilir', '⌚'),
    ('Taşınabilir SSD 1TB', '1050 MB/s okuma, USB 3.2, şifreleme destekli', 2199.00, 60, 'Depolama', '💾'),
    ('Kablosuz Mouse', 'Ergonomic tasarım, 2.4GHz + Bluetooth çift mod', 549.00, 80, 'Bilgisayar', '🖱️'),
    ('Masa Lambası', 'LED, 5 renk modu, dokunmatik dimmer', 379.00, 45, 'Ofis', '💡'),
    ('Bluetooth Hoparlör', '360° ses, IPX7 su geçirmez, 24 saat pil', 799.00, 35, 'Ses & Müzik', '🔊')
) AS v(name, description, price, stock, category, emoji)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = v.name);
