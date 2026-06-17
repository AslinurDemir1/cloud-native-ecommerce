# AWS Deployment Rehberi

## Ön Gereksinimler

- AWS hesabı
- AWS CLI kurulu ve yapılandırılmış (`aws configure`)
- Docker image ECR'da veya EC2'de build edilecek

---

## Adım 1: VPC ve Ağ

1. **VPC oluştur:** `10.0.0.0/16`
2. **2 Availability Zone** seç (ör. eu-central-1a, eu-central-1b)
3. **Public subnet'ler:** Internet Gateway bağlı, route `0.0.0.0/0 → IGW`
4. **Private subnet'ler:** NAT Gateway üzerinden outbound internet
5. **RDS subnet group:** Private subnet'leri ekle

## Adım 2: Security Groups

### sg-alb
- Inbound: 80, 443 from 0.0.0.0/0
- Outbound: All

### sg-ec2
- Inbound: 3000 from sg-alb
- Outbound: All (veya sadece 5432 → sg-rds)

### sg-rds
- Inbound: 5432 from sg-ec2
- Outbound: None

## Adım 3: RDS PostgreSQL

```
Engine: PostgreSQL 15
Instance: db.t3.micro (free tier)
Storage: 20 GB gp2
Multi-AZ: Hayır (maliyet için)
Public access: Hayır
VPC: Yukarıdaki VPC
Subnet group: Private subnets
Security group: sg-rds
Backup retention: 7 gün
Master username: ecommerce_admin
Master password: [güçlü şifre - Secrets Manager'a kaydet]
```

**Schema uygulama:** Bastion EC2 veya Systems Manager Session Manager ile:
```bash
psql -h RDS-ENDPOINT -U ecommerce_admin -d ecommerce -f schema.sql
```

## Adım 4: ECR ve Docker Image

```bash
# ECR repo oluştur
aws ecr create-repository --repository-name ecommerce-api

# Login
aws ecr get-login-password --region eu-central-1 | docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.eu-central-1.amazonaws.com

# Build & push
docker build -t ecommerce-api .
docker tag ecommerce-api:latest ACCOUNT_ID.dkr.ecr.eu-central-1.amazonaws.com/ecommerce-api:latest
docker push ACCOUNT_ID.dkr.ecr.eu-central-1.amazonaws.com/ecommerce-api:latest
```

## Adım 5: Launch Template

**AMI:** Amazon Linux 2023

**User Data script (örnek):**
```bash
#!/bin/bash
yum update -y
yum install -y docker
systemctl start docker
systemctl enable docker
usermod -aG docker ec2-user

# ECR login
aws ecr get-login-password --region eu-central-1 | docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.eu-central-1.amazonaws.com

# DB şifresini Secrets Manager'dan al (IAM role gerekli)
DB_PASSWORD=$(aws secretsmanager get-secret-value --secret-id ecommerce/db --query SecretString --output text | jq -r .password)

docker run -d -p 3000:3000 \
  -e NODE_ENV=production \
  -e DB_HOST=RDS-ENDPOINT \
  -e DB_PORT=5432 \
  -e DB_NAME=ecommerce \
  -e DB_USER=ecommerce_admin \
  -e DB_PASSWORD=$DB_PASSWORD \
  ACCOUNT_ID.dkr.ecr.eu-central-1.amazonaws.com/ecommerce-api:latest
```

**IAM Instance Profile:** ECR pull + Secrets Manager read yetkisi

## Adım 6: Application Load Balancer

1. **Target Group:** Port 3000, protocol HTTP, health check `/health`
2. **ALB:** Internet-facing, public subnet'lerde
3. **Listener:** HTTP:80 → target group (HTTPS için ACM sertifikası ekle)

## Adım 7: Auto Scaling Group

```
Launch template: Yukarıdaki template
Min: 2
Desired: 2
Max: 4
VPC zones: Private subnet A + B
Load balancer: ALB target group'a bağla
Health check: ELB (ALB health check kullan)

Scaling policy:
  - Target tracking: CPU 70%
  - veya Step scaling: CPU > 70% → +1 instance
```

## Adım 8: Doğrulama

```bash
# ALB DNS name'i al
aws elbv2 describe-load-balancers --query 'LoadBalancers[0].DNSName'

# Test
curl http://ALB-DNS/health
curl http://ALB-DNS/api/products
```

## Adım 9: Temizlik (Ödev sonrası)

```bash
# ASG → ALB → EC2 → RDS → NAT → VPC sırasıyla sil
# Unutma: RDS ve NAT Gateway maliyetli!
```
