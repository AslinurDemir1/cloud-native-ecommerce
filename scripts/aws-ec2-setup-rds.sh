#!/bin/bash
# Amazon RDS ile deploy (Docker DB kullanmaz)
set -e

APP_DIR="${APP_DIR:-/home/ubuntu/ecommerce}"
COMPOSE_FILE="docker-compose.rds.yml"

echo "=== AWS EC2 + Amazon RDS Deploy ==="

if [ ! -f "$APP_DIR/.env" ]; then
  echo "HATA: $APP_DIR/.env bulunamadi!"
  echo "Once .env.rds.example dosyasini .env olarak duzenle."
  exit 1
fi

set -a
source "$APP_DIR/.env"
set +a

if [ -z "$DB_HOST" ] || [ "$DB_HOST" = "db" ] || [ "$DB_HOST" = "localhost" ]; then
  echo "HATA: .env icinde DB_HOST RDS endpoint olmali!"
  exit 1
fi

if ! command -v docker &>/dev/null; then
  sudo apt-get update -y
  sudo apt-get install -y docker.io docker-compose-v2
  sudo systemctl enable --now docker
  sudo usermod -aG docker ubuntu
fi

cd "$APP_DIR"

echo "RDS'e baglanti test ediliyor: $DB_HOST"
sudo docker compose -f "$COMPOSE_FILE" down 2>/dev/null || true
sudo docker compose -f "$COMPOSE_FILE" up -d --build

echo "Migration ve servisler basliyor (45 sn)..."
sleep 45

if curl -sf http://localhost/health; then
  echo ""
  echo "=== RDS DEPLOY BASARILI ==="
  curl -s http://localhost/api/products | head -c 200
  echo "..."
else
  echo "HATA: Health check basarisiz. Loglar:"
  sudo docker compose -f "$COMPOSE_FILE" logs --tail=30
  exit 1
fi

PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo "54.89.78.190")
echo ""
echo "Site: http://${PUBLIC_IP}/"
