#!/bin/sh
set -e

echo "Veritabanı bağlantısı bekleniyor..."
node scripts/wait-for-db.js

echo "Migration çalıştırılıyor..."
node database/migrate.js

echo "Uygulama başlatılıyor..."
exec node src/app.js
