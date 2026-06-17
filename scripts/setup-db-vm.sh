#!/bin/bash
# db-vm üzerinde PostgreSQL kurar
set -e

DB_PASSWORD="${DB_PASSWORD:-ecommerce_secret}"

sudo dnf install -y docker 2>/dev/null || sudo yum install -y docker
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER" 2>/dev/null || true

sudo docker run -d --name postgres \
  -e POSTGRES_DB=ecommerce \
  -e POSTGRES_USER=ecommerce \
  -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  -p 5432:5432 \
  --restart unless-stopped \
  postgres:15-alpine

echo "PostgreSQL hazır."
echo "DB_HOST=$(hostname -I | awk '{print $1}')"
echo "DB_PASSWORD=$DB_PASSWORD"
