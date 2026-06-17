#!/bin/bash
# Ubuntu EC2 üzerinde e-ticaret stack'i kurar
set -e

APP_DIR="${APP_DIR:-/home/ubuntu/ecommerce}"
DB_PASSWORD="${DB_PASSWORD:-Ecommerce2024!Secret}"

echo "=== AWS Ubuntu EC2 Deploy ==="

# Docker kur
if ! command -v docker &>/dev/null; then
  sudo apt-get update -y
  sudo apt-get install -y docker.io docker-compose-v2 git curl
  sudo systemctl enable --now docker
  sudo usermod -aG docker ubuntu
  echo "Docker kuruldu. 'newgrp docker' calistir veya oturumu yenile."
fi

# docker compose v2 veya plugin kontrol
if ! docker compose version &>/dev/null; then
  sudo apt-get install -y docker-compose-plugin 2>/dev/null || true
fi

cd "$APP_DIR"

cat > .env << EOF
DB_PASSWORD=$DB_PASSWORD
EOF
export DB_PASSWORD

echo "Container'lar baslatiliyor..."
sudo docker compose -f docker-compose.aws.yml down 2>/dev/null || true
sudo docker compose -f docker-compose.aws.yml up -d --build

echo "Bekleniyor (30 sn)..."
sleep 30

curl -sf http://localhost/health && echo "" || sudo docker compose -f docker-compose.aws.yml logs --tail=20

PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || hostname -I | awk '{print $1}')
echo ""
echo "=== HAZIR ==="
echo "Site: http://${PUBLIC_IP}/"
echo "Health: http://${PUBLIC_IP}/health"
echo ""
echo "Load balancer testi:"
for i in 1 2 3 4 5; do curl -s "http://localhost/api/info" | grep -o '"instance":"[^"]*"'; done
