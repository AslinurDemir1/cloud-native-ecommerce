#!/bin/bash
# Tek EC2 üzerinde tüm stack'i kurar (AWS Free Tier - 0 TL)
set -e

APP_DIR="/home/ec2-user/ecommerce"
DB_PASSWORD="${DB_PASSWORD:-Ecommerce2024!Secret}"

echo "=== AWS EC2 Deploy ==="

# Amazon Linux 2023
sudo dnf update -y
sudo dnf install -y docker git
sudo systemctl enable --now docker
sudo usermod -aG docker ec2-user

# Docker Compose plugin
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -SL https://github.com/docker/compose/releases/download/v2.24.0/docker-compose-linux-x86_64 \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

# Proje dizini (git clone veya scp ile gelmiş olmalı)
mkdir -p "$APP_DIR"
cd "$APP_DIR"

# .env
cat > .env << EOF
DB_PASSWORD=$DB_PASSWORD
EOF

export DB_PASSWORD

# Build & start (nginx port 80)
sudo docker compose -f docker-compose.aws.yml up -d --build

echo "Deploy tamamlandı!"
sleep 15
curl -sf http://localhost/health && echo "" || echo "Health check bekleniyor..."
PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo "PUBLIC_IP")
echo "Uygulama: http://${PUBLIC_IP}/"
