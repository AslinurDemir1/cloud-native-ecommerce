# Proje 4: Cloud-Native E-Ticaret Platformu

> Otomatik ölçeklendirme, veritabanı yönetimi ve güvenlik odaklı e-ticaret uygulaması

## 1. Gereksinim Analizi

### Zorunlu Fonksiyonel Gereksinimler

| Alan | Gereksinim | Karşılama |
|------|------------|-----------|
| E-ticaret | Ürün listeleme, sepet, sipariş | REST API + basit frontend |
| Backend | PHP / .NET / Node / Java / Python | **Node.js + Express** (bu iskelet) |
| Veritabanı | MySQL / PostgreSQL / MongoDB | **PostgreSQL** |
| Bulut | AWS / Azure / GCP | **AWS** (EC2 + RDS + ALB + Auto Scaling) |
| Ölçeklendirme | Load Balancer + Auto Scaling | Application Load Balancer + ASG |
| DB yönetimi | Yönetilen veritabanı, yedekleme | Amazon RDS |
| Güvenlik | HTTPS, gizli bilgiler, erişim kontrolü | TLS, Secrets Manager, Security Groups |

### Ödev Teslim Kriterleri (Kontrol Listesi)

- [ ] E-ticaret uygulaması bulutta çalışıyor
- [ ] Load Balancer arkasında en az 2 instance
- [ ] Auto Scaling tanımlı (CPU veya istek bazlı)
- [ ] Veritabanı yönetilen serviste (RDS / Azure SQL / Cloud SQL)
- [ ] Veritabanı güvenliği (private subnet, şifre, yedekleme)
- [ ] HTTPS veya en azından güvenli erişim
- [ ] Proje dokümantasyonu ve mimari diyagram

---

## 2. Teknoloji Seçimi (Önerilen Stack)

```
Frontend (opsiyonel)  →  Static HTML veya React
Backend API           →  Node.js 20 + Express.js
Veritabanı            →  PostgreSQL 15
Container             →  Docker
Bulut                 →  AWS
  ├── EC2               →  Uygulama sunucuları
  ├── RDS               →  PostgreSQL
  ├── ALB               →  Elastic Load Balancer
  ├── Auto Scaling Group→  Otomatik ölçeklendirme
  └── VPC               →  Ağ izolasyonu
```

**Neden bu stack?**
- Express: Hızlı geliştirme, bol dokümantasyon
- PostgreSQL: E-ticaret için ilişkisel veri (ürün, sipariş, stok)
- AWS: Ödevde en çok örnek bulunan platform (EC2 + RDS + ASG)

> Alternatif: Django + PostgreSQL + GCP veya ASP.NET Core + Azure App Service de geçerlidir.

---

## 3. Mimari Diyagram

```
                    ┌─────────────────┐
                    │   Kullanıcılar  │
                    └────────┬────────┘
                             │ HTTPS
                    ┌────────▼────────┐
                    │  Route 53 / DNS │
                    └────────┬────────┘
                             │
              ┌──────────────▼──────────────┐
              │  Application Load Balancer  │
              │  (Public Subnet)            │
              └──────────────┬──────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
  ┌──────▼──────┐     ┌──────▼──────┐     ┌──────▼──────┐
  │  EC2 #1     │     │  EC2 #2     │     │  EC2 #N     │
  │  Express    │     │  Express    │     │  (ASG)      │
  │  Docker     │     │  Docker     │     │             │
  └──────┬──────┘     └──────┬──────┘     └──────┬──────┘
         │                   │                   │
         └───────────────────┼───────────────────┘
                             │ (Private Subnet)
                    ┌────────▼────────┐
                    │  Amazon RDS     │
                    │  PostgreSQL     │
                    └─────────────────┘
```

---

## 4. Proje Yapısı

```
cloud-native-ecommerce/
├── README.md                 # Bu dosya
├── docs/
│   ├── ARCHITECTURE.md       # Mimari detay
│   ├── DEPLOYMENT-AWS.md     # AWS adım adım
│   └── SECURITY.md           # Güvenlik checklist
├── src/
│   ├── app.js                # Express giriş noktası
│   ├── config/
│   │   └── database.js       # DB bağlantısı
│   ├── routes/
│   │   ├── products.js
│   │   ├── cart.js
│   │   └── orders.js
│   ├── models/               # Sequelize modelleri
│   └── middleware/
│       └── errorHandler.js
├── database/
│   └── schema.sql            # Tablo tanımları
├── public/                   # Statik frontend
├── Dockerfile
├── docker-compose.yml        # Lokal geliştirme
├── .env.example
└── package.json
```

---

## 5. Adım Adım Yapılacaklar

### Faz 1: Lokal Geliştirme (Hafta 1)

| # | Görev | Süre |
|---|-------|------|
| 1.1 | Node.js 20 ve Docker Desktop kur | 30 dk |
| 1.2 | `npm install` çalıştır | 5 dk |
| 1.3 | `.env.example` → `.env` kopyala | 5 dk |
| 1.4 | `docker-compose up -d` ile PostgreSQL başlat | 10 dk |
| 1.5 | `npm run db:migrate` ile tabloları oluştur | 5 dk |
| 1.6 | `npm run dev` ile API'yi test et | 15 dk |
| 1.7 | Postman/curl ile endpoint'leri dene | 1 saat |
| 1.8 | Basit frontend'i (`public/`) test et | 30 dk |

**Test komutları:**
```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/products
```

### Faz 2: Docker ve Production Hazırlığı (Hafta 1-2)

| # | Görev | Süre |
|---|-------|------|
| 2.1 | `docker build -t ecommerce-api .` | 15 dk |
| 2.2 | Container'ı lokal çalıştır ve test et | 30 dk |
| 2.3 | Health check endpoint'inin çalıştığını doğrula | 10 dk |
| 2.4 | ECR'a image push et (AWS) | 30 dk |

### Faz 3: AWS Altyapısı (Hafta 2)

| # | Görev | Detay |
|---|-------|-------|
| 3.1 | AWS hesabı oluştur | Free tier yeterli |
| 3.2 | VPC oluştur | 2 public + 2 private subnet, 2 AZ |
| 3.3 | RDS PostgreSQL | Private subnet, Multi-AZ opsiyonel |
| 3.4 | Security Groups | ALB: 80/443, EC2: ALB'den 3000, RDS: EC2'den 5432 |
| 3.5 | Launch Template | AMI + Docker + user-data script |
| 3.6 | Application Load Balancer | Target group → EC2:3000 |
| 3.7 | Auto Scaling Group | Min: 2, Max: 4, CPU > 70% scale out |
| 3.8 | RDS'e schema.sql uygula | psql veya bastion host |

Detaylı adımlar: [docs/DEPLOYMENT-AWS.md](docs/DEPLOYMENT-AWS.md)

### Faz 4: Güvenlik (Hafta 2-3)

| # | Görev |
|---|-------|
| 4.1 | RDS şifresini Secrets Manager'da sakla |
| 4.2 | EC2 IAM role (Secrets Manager okuma) |
| 4.3 | RDS public erişim KAPALI |
| 4.4 | ALB'de HTTPS (ACM sertifikası) |
| 4.5 | `.env` dosyasını repoya ekleme |
| 4.6 | RDS otomatik yedekleme açık (7 gün) |

Detay: [docs/SECURITY.md](docs/SECURITY.md)

### Faz 5: Test ve Ölçeklendirme Kanıtı (Hafta 3)

| # | Görev |
|---|-------|
| 5.1 | ALB DNS üzerinden uygulamaya eriş |
| 5.2 | 2+ EC2 instance'ın healthy olduğunu doğrula |
| 5.3 | Load test (Apache Bench veya k6) |
| 5.4 | Auto Scaling'in tetiklendiğini göster (ekran görüntüsü) |
| 5.5 | RDS bağlantısının çalıştığını doğrula |

**Load test örneği:**
```bash
ab -n 5000 -c 50 http://ALB-DNS-NAME/api/products
```

### Faz 6: Dokümantasyon ve Teslim (Hafta 3)

| # | Görev |
|---|-------|
| 6.1 | Mimari diyagram (draw.io veya Mermaid) |
| 6.2 | Kurulum ve deploy adımları |
| 6.3 | API endpoint listesi |
| 6.4 | Güvenlik önlemleri özeti |
| 6.5 | Ekran görüntüleri: AWS Console, çalışan uygulama |
| 6.6 | (Opsiyonel) Demo videosu |

---

## 6. API Endpoint Özeti

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/health` | Sağlık kontrolü (ALB için) |
| GET | `/api/products` | Ürün listesi |
| GET | `/api/products/:id` | Ürün detayı |
| POST | `/api/cart` | Sepete ekle |
| GET | `/api/cart/:sessionId` | Sepeti görüntüle |
| POST | `/api/orders` | Sipariş oluştur |
| GET | `/api/orders/:id` | Sipariş detayı |

---

## 7. Maliyet Tahmini (AWS Free Tier)

| Servis | Free Tier | Tahmini Aylık |
|--------|-----------|---------------|
| EC2 t3.micro | 750 saat/ay | ~$0 (1 yıl) |
| RDS db.t3.micro | 750 saat/ay | ~$0 (1 yıl) |
| ALB | Yok | ~$16/ay |
| Data transfer | 15 GB | Genelde düşük |

> Ödev süresince ALB dışında maliyet minimal. İş bitince kaynakları sil!

---

## 8. Hızlı Başlangıç

```bash
# Bağımlılıklar
npm install

# Ortam değişkenleri
copy .env.example .env

# Veritabanı + uygulama (Docker)
docker-compose up -d

# Geliştirme sunucusu
npm run dev
```

Tarayıcı: http://localhost:3000

---

## 9. Alternatif Bulut Platformları

### Azure App Service
- App Service Plan (B1) + Azure Database for PostgreSQL
- Built-in auto scale rules
- Daha az altyapı yönetimi

### Google Cloud
- Compute Engine MIG + Cloud SQL + HTTP(S) Load Balancer
- Benzer mimari, farklı konsol

Bu iskelet AWS odaklıdır; backend kodu platformdan bağımsızdır.
