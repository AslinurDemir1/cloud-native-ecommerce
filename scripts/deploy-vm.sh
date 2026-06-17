#!/bin/bash
# Oracle Cloud VM'de uygulamayı kurar
set -e

APP_DIR="${APP_DIR:-/home/opc/ecommerce}"
REPO_URL="${REPO_URL:-.}"

echo "=== E-Ticaret Deploy Script ==="

# Docker kur (Oracle Linux)
if ! command -v docker &>/dev/null; then
  sudo dnf install -y docker-engine git 2>/dev/null || sudo yum install -y docker git
  sudo systemctl enable --now docker
  sudo usermod -aG docker "$USER"
  echo "Docker kuruldu. Oturumu kapatıp tekrar aç veya: newgrp docker"
fi

mkdir -p "$APP_DIR"
if [ "$REPO_URL" != "." ]; then
  git clone "$REPO_URL" "$APP_DIR"
fi
cd "$APP_DIR"

# .env oluştur (Oracle'dan gelen DB bilgileriyle güncelle)
if [ ! -f .env ]; then
  cp .env.example .env
  echo "⚠️  .env dosyasını DB bilgilerinle düzenle!"
fi

# Build & run
docker build -t ecommerce-api .
docker stop ecommerce-api 2>/dev/null || true
docker rm ecommerce-api 2>/dev/null || true

source .env 2>/dev/null || true
docker run -d \
  --name ecommerce-api \
  --restart unless-stopped \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e INSTANCE_ID="${INSTANCE_ID:-vm-1}" \
  -e DB_HOST="${DB_HOST}" \
  -e DB_PORT="${DB_PORT:-5432}" \
  -e DB_NAME="${DB_NAME:-ecommerce}" \
  -e DB_USER="${DB_USER}" \
  -e DB_PASSWORD="${DB_PASSWORD}" \
  -e DB_SSL="${DB_SSL:-true}" \
  ecommerce-api

echo "✅ Uygulama çalışıyor: http://$(curl -s ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}'):3000"
curl -sf http://localhost:3000/health && echo "" || echo "Health check bekleniyor..."
