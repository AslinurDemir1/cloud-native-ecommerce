# Güvenlik Checklist

## Veritabanı Güvenliği

- [ ] RDS **public erişim kapalı**
- [ ] RDS sadece EC2 security group'tan 5432 kabul ediyor
- [ ] Güçlü master şifre (16+ karakter, karma)
- [ ] Şifre **Secrets Manager** veya Parameter Store'da (kodda değil)
- [ ] Otomatik yedekleme açık (min 7 gün)
- [ ] Encryption at rest (RDS default AES-256)
- [ ] SSL bağlantı (`DB_SSL=true` production'da)

## Uygulama Güvenliği

- [ ] `.env` dosyası `.gitignore`'da
- [ ] Production'da `NODE_ENV=production`
- [ ] Helmet.js HTTP güvenlik header'ları
- [ ] Input validation (express-validator)
- [ ] SQL injection koruması (parametreli sorgular / ORM)
- [ ] Rate limiting (opsiyonel, DDoS azaltma)

## Ağ Güvenliği

- [ ] EC2 private subnet'te (doğrudan internet erişimi yok)
- [ ] ALB dış dünyaya açık, EC2 sadece ALB'den
- [ ] Security group **least privilege** (minimum port)
- [ ] HTTPS (ACM + ALB listener 443)

## IAM

- [ ] EC2 instance role: sadece gerekli yetkiler (ECR, Secrets Manager)
- [ ] Root hesap MFA aktif
- [ ] Deployment için IAM user veya role (root kullanma)

## Operasyonel

- [ ] CloudWatch logları aktif
- [ ] RDS ve EC2 metrikleri izleniyor
- [ ] Ödev bitince kaynaklar siliniyor (maliyet + güvenlik)
