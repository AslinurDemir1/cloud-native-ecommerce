# Amazon RDS Kurulum Rehberi (Free Tier — 0 TL)

> RDS ekleyince ödevde **"yönetilen veritabanı"** gereksinimi karşılanır.

---

## Ön koşul

- EC2 instance çalışıyor (`54.89.78.190`)
- EC2 Security Group: `launch-wizard-1`

---

## Adım 1: RDS Oluştur (AWS Console, ~10 dk)

1. AWS Console → **RDS** → **Veritabanları** → **Veritabanı oluştur**
2. Ayarlar:

| Alan | Değer |
|------|-------|
| Oluşturma yöntemi | Standart oluştur |
| Motor | **PostgreSQL** |
| Şablon | **Free tier** |
| DB instance identifier | `ecommerce-db` |
| Master username | `postgres` |
| Master password | Güçlü şifre (not al!) |
| Instance class | **db.t3.micro** veya **db.t4g.micro** |
| Storage | 20 GB (default) |
| Public erişim | **Hayır** |
| VPC | EC2 ile **aynı VPC** (genelde default) |
| Security group | Yeni oluştur: `rds-ecommerce-sg` |
| Initial database name | `ecommerce` |
| Yedekleme | 7 gün (default) |

3. **Veritabanı oluştur** → 5–10 dk bekle (Durum: Available)

4. RDS sayfasından **Endpoint** kopyala:
   ```
   ecommerce-db.xxxxx.eu-north-1.rds.amazonaws.com
   ```

---

## Adım 2: Security Group — RDS'e EC2 erişimi (2 dk)

1. **EC2 → Security Groups → `rds-ecommerce-sg`** (RDS oluştururken oluştu)
2. **Gelen kurallar → Düzenle → Kural ekle:**

| Tür | Port | Kaynak |
|-----|------|--------|
| PostgreSQL | 5432 | **launch-wizard-1** (EC2 security group) |

> Kaynak olarak EC2'nin security group ID'sini seç (`sg-0def2d04765a5a390`)

---

## Adım 3: EC2'de .env dosyası oluştur

SSH ile EC2'ye bağlan:

```bash
ssh -i "cardiocloud-key.pem" ubuntu@54.89.78.190
```

```bash
cd ~/ecommerce
nano .env
```

İçeriği yapıştır (kendi değerlerinle):

```env
NODE_ENV=production
DB_HOST=ecommerce-db.xxxxx.eu-north-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=ecommerce
DB_USER=postgres
DB_PASSWORD=SeninRdsSifren
DB_SSL=true
```

Kaydet: `Ctrl+O`, `Enter`, `Ctrl+X`

---

## Adım 4: RDS modunda deploy

EC2 içinde:

```bash
chmod +x scripts/aws-ec2-setup-rds.sh
./scripts/aws-ec2-setup-rds.sh
```

Veya Windows'tan (PowerShell):

```powershell
ssh -i "C:\Users\NUR\Downloads\cardiocloud-key.pem" ubuntu@54.89.78.190 "cd ~/ecommerce && chmod +x scripts/aws-ec2-setup-rds.sh && ./scripts/aws-ec2-setup-rds.sh"
```

---

## Adım 5: Test

```bash
curl http://localhost/health
curl http://localhost/api/products
```

Tarayıcı: **http://54.89.78.190/**

---

## Ne değişti?

| Önce | Sonra |
|------|-------|
| PostgreSQL Docker container | **Amazon RDS PostgreSQL** |
| docker-compose.aws.yml | **docker-compose.rds.yml** |
| Yönetilen DB yok | ✅ RDS (yedekleme, patching AWS'de) |

Docker'daki `db` container artık çalışmaz — veritabanı tamamen RDS'te.

---

## Sorun giderme

**Connection timeout:**
- RDS ve EC2 aynı VPC'de mi?
- RDS security group'ta 5432, EC2 SG'den açık mı?

**SSL hatası:**
- `.env` içinde `DB_SSL=true` olsun

**Authentication failed:**
- DB_USER: `postgres`
- DB_NAME: `ecommerce`
- Şifreyi RDS oluştururken girdiğinle eşleştir

**Migration hatası:**
```bash
sudo docker compose -f docker-compose.rds.yml logs api1
```

---

## Raporda yaz

> Veritabanı Amazon RDS PostgreSQL (db.t3.micro, Free Tier) üzerinde yönetilmektedir.  
> Otomatik yedekleme 7 gün, public erişim kapalı, yalnızca EC2 Security Group'tan 5432 portu açıktır.

---

## Maliyet

| Kaynak | Free Tier |
|--------|-----------|
| RDS db.t3.micro | 750 saat/ay (12 ay) |
| 20 GB storage | Ücretsiz |

İş bitince RDS'i de **sil** veya **stop** et (RDS stop edilebilir max 7 gün).
