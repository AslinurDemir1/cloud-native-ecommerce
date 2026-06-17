# AWS ile Ücretsiz Tamamlama Rehberi

> **Evet, AWS ile tamamlayabilirsin.**  
> Tek şart: **ALB ve NAT Gateway kullanma** — ikisi de free tier değil (~16–32$/ay).

---

## Ücretsiz AWS Kaynakları (Yeni Hesap, 12 Ay)

| Kaynak | Free Tier | Ödevde Kullanım |
|--------|-----------|-----------------|
| EC2 t2.micro / t3.micro | 750 saat/ay | Uygulama + Load Balancer |
| RDS db.t3.micro PostgreSQL | 750 saat/ay | Yönetilen veritabanı (opsiyonel) |
| EBS 30 GB | Ücretsiz | Disk |
| ~~ALB~~ | ❌ Ücretli | **Kullanma** → nginx kullan |
| ~~NAT Gateway~~ | ❌ Ücretli | **Kullanma** → public subnet |

---

## Önerilen Mimari (0 TL)

### Seçenek A — Hızlı (1 EC2, ~45 dk) ⭐ ÖNERİLEN

Tek `t2.micro` üzerinde Docker ile:
- 2 API container (horizontal scaling kanıtı)
- nginx container (Load Balancer görevi)
- PostgreSQL container (veritabanı)

```
Kullanıcı → EC2 Public IP :80
              └── nginx (Load Balancer)
                    ├── api-1 (Express)
                    └── api-2 (Express)
                          ↓
                     PostgreSQL (Docker)
```

**Ödev gereksinimleri:**
| Gereksinim | Karşılama |
|------------|-----------|
| E-ticaret | ✅ |
| Node.js backend | ✅ |
| PostgreSQL | ✅ (Docker içinde) |
| Load Balancer | ✅ nginx reverse proxy |
| 2 instance scaling | ✅ 2 API container |
| DB güvenliği | ✅ Security Group, şifre |

Raporda yaz: *"Production ortamında AWS Application Load Balancer ve Auto Scaling Group kullanılır; maliyet nedeniyle demo ortamında nginx tabanlı load balancing uygulanmıştır."*

---

### Seçenek B — Tam AWS (3 EC2 + RDS, ~90 dk)

| VM | Rol |
|----|-----|
| `lb-ec2` | nginx Load Balancer (port 80) |
| `app-ec2-1` | API instance 1 |
| `app-ec2-2` | API instance 2 |
| RDS | PostgreSQL (yönetilen DB) |

> 3 EC2 aynı anda 7/24 çalışırsa 750 saat limitini aşarsın.  
> **Sadece demo/test sırasında çalıştır**, bitince instance'ları **Stop** et.

---

# SEÇENEK A — Adım Adım (Tek EC2)

## Adım 1: AWS Hesabı (5 dk)

1. https://aws.amazon.com/free/ → **Create a Free Account**
2. Region: **eu-central-1 (Frankfurt)** veya **eu-west-1 (Ireland)**

## Adım 2: Security Group (5 dk)

**EC2 → Security Groups → Create**

| Type | Port | Source |
|------|------|--------|
| SSH | 22 | My IP |
| HTTP | 80 | 0.0.0.0/0 |
| Custom TCP | 3000 | My IP (debug, opsiyonel) |

## Adım 3: EC2 Oluştur (10 dk)

**EC2 → Launch Instance**

| Ayar | Değer |
|------|-------|
| Name | `ecommerce-app` |
| AMI | **Amazon Linux 2023** |
| Instance type | **t2.micro** (Free tier eligible) |
| Key pair | Yeni oluştur, `.pem` indir |
| Security group | Yukarıdaki SG |
| Storage | 8 GB (default yeterli) |

**Launch instance**

## Adım 4: Projeyi EC2'ye Yükle (10 dk)

Windows PowerShell:

```powershell
# PEM izinleri (WSL veya Git Bash kullan)
scp -i "C:\path\to\key.pem" -r d:\projects\cloud-native-ecommerce ec2-user@EC2_PUBLIC_IP:~/
```

Public IP: EC2 Console → instance → **Public IPv4 address**

## Adım 5: EC2'de Deploy (15 dk)

SSH ile bağlan (Git Bash veya WSL):

```bash
ssh -i key.pem ec2-user@EC2_PUBLIC_IP

cd ~/cloud-native-ecommerce
chmod +x scripts/aws-ec2-setup.sh
./scripts/aws-ec2-setup.sh
```

Veya manuel:

```bash
sudo dnf install -y docker git
sudo systemctl enable --now docker
sudo usermod -aG docker ec2-user
newgrp docker

cd ~/cloud-native-ecommerce
echo "DB_PASSWORD=GucluSifre123!" > .env
sudo docker compose -f docker-compose.aws.yml up -d --build
```

## Adım 6: Test (5 dk)

Tarayıcı: `http://EC2_PUBLIC_IP/`

```bash
curl http://EC2_PUBLIC_IP/health
curl http://EC2_PUBLIC_IP/api/products

# Load balancer kanıtı (farklı instance'lar)
for i in {1..10}; do curl -s http://EC2_PUBLIC_IP/api/info; echo; done
```

## Adım 7: Ekran Görüntüsü + Rapor

- [ ] EC2 instance **running**
- [ ] Security Group kuralları
- [ ] Site açık (ürün listesi)
- [ ] `/api/info` farklı instance (`aws-api-1`, `aws-api-2`)
- [ ] `docs/TESLIM-RAPORU.md` doldur

## Adım 8: İş Bitince — MUTLAKA STOP ET

EC2 Console → Instance → **Stop** (Terminate değil, sonra tekrar açabilirsin)

---

# SEÇENEK B — RDS ile (Yönetilen DB)

## RDS Oluştur

**RDS → Create database**

| Ayar | Değer |
|------|-------|
| Engine | PostgreSQL |
| Template | **Free tier** |
| Instance | db.t3.micro |
| Public access | **No** |
| VPC security group | EC2 SG'den 5432 izni |

EC2'de `.env` güncelle:

```env
DB_HOST=ecommerce.xxxxx.eu-central-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=ecommerce
DB_USER=postgres
DB_PASSWORD=...
DB_SSL=true
```

`docker-compose.aws.yml` içinde `db` servisini kaldır, sadece api1+api2+nginx çalıştır.

---

# Auto Scaling Hakkında

AWS **Auto Scaling Group** free tier'da ücretsizdir ama **ALB olmadan** tam anlamıyla çalışmaz ve ALB ücretli.

**Ödev raporunda şunu yaz:**

> Sistem, Load Balancer arkasında 2 uygulama instance'ı ile horizontal scaling prensibini uygular.  
> Demo ortamında maliyet optimizasyonu için tek EC2 üzerinde 2 container replica kullanılmıştır.  
> Production'da Auto Scaling Group (min: 2, max: 4) + Application Load Balancer yapılandırılacaktır.

Bu akademik ödevler için genelde kabul edilir.

---

# Maliyet Tuzağı — BUNLARA DOKUNMA

| Servis | Aylık Maliyet |
|--------|---------------|
| Application Load Balancer | ~16$ |
| NAT Gateway | ~32$ |
| Elastic IP (kullanılmayan) | ~3.6$ |
| t2.micro 750 saat aşımı | ~7.5$/ay |

---

# Hızlı Checklist

```
[ ] AWS hesabı açıldı
[ ] t2.micro EC2 oluşturuldu
[ ] Security Group: 22, 80 açık
[ ] Proje scp ile yüklendi
[ ] docker-compose.aws.yml çalıştı
[ ] http://EC2_IP/ açılıyor
[ ] Load test: 2 farklı instance görünüyor
[ ] Rapor yazıldı
[ ] EC2 stop edildi
```

---

# Sorun Giderme

**Site açılmıyor:**
- Security Group'ta port 80 açık mı?
- `sudo docker compose -f docker-compose.aws.yml ps` → hepsi healthy mi?
- `sudo docker compose -f docker-compose.aws.yml logs`

**Migration hatası:**
- DB container healthy mi? 30 sn bekle, tekrar dene

**SSH bağlanamıyorum:**
- Key pair doğru mu?
- Security Group'ta SSH (22) senin IP'nden mi?
