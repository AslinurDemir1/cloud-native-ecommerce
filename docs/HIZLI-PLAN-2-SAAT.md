# 2 Saatlik Teslim Planı — ÜCRETSİZ Bulut

> **Önemli:** AWS ALB aylık ~16$ tutar, free tier değil.  
> **En iyi ücretsiz seçenek: Oracle Cloud Always Free** (Load Balancer + 2 VM + PostgreSQL = 0 TL)

---

## Zaman Planı (120 dakika)

| Dakika | Sen (Bulut) | Ben (Kod - hazır) |
|--------|-------------|-------------------|
| 0-15 | Oracle Cloud hesabı aç | ✅ Kod tamam |
| 15-35 | 2 VM + PostgreSQL oluştur | — |
| 35-55 | Load Balancer kur | — |
| 55-75 | Projeyi VM'lere deploy et | — |
| 75-90 | Test + ekran görüntüsü al | — |
| 90-120 | Rapor yaz | — |

---

## ADIM 1: Oracle Cloud Hesabı (15 dk)

1. https://www.oracle.com/cloud/free/ → **Start for free**
2. Hesap oluştur (kredi kartı doğrulama isteyebilir, **Always Free kaynaklar ücret almaz**)
3. Region seç: **Germany Central (Frankfurt)** veya **UK South** (Always Free LB destekli bölgeler)

---

## ADIM 2: Ağ ve Güvenlik (10 dk)

### VCN (Virtual Cloud Network) oluştur
1. **Networking → Virtual Cloud Networks → Create VCN**
2. "VCN with Internet Connectivity" seç → Create
3. Public subnet otomatik oluşur

### Security List (Firewall) — Ingress kuralları ekle
| Port | Kaynak | Açıklama |
|------|--------|----------|
| 22 | 0.0.0.0/0 | SSH |
| 80 | 0.0.0.0/0 | HTTP (Load Balancer) |
| 3000 | 10.0.0.0/16 | API (internal) |

---

## ADIM 3: PostgreSQL Veritabanı (15 dk)

**Seçenek A — VM içinde PostgreSQL (en kolay, 0 TL):**
- DB'yi `db-vm` adlı küçük bir VM'de Docker ile çalıştır
- Veya api-vm ile aynı makinede (ödev için yeterli)

**Seçenek B — Oracle Base Database (Always Free):**
1. **Oracle → Bare Metal, Compute → Create DB System**
2. Always Free shape seç (AMD, 1 OCPU)
3. Public IP verme, private subnet kullan

**Ödev için Seçenek A yeterli** — 3 Always Free VM:
- `db-vm` → PostgreSQL (Docker)
- `app-vm-1` → API instance 1
- `app-vm-2` → API instance 2

---

## ADIM 4: 3 VM Oluştur (15 dk)

**Compute → Instances → Create Instance** (3 kez tekrarla)

| Ayar | Değer |
|------|-------|
| Image | Oracle Linux 8 |
| Shape | **VM.Standard.E2.1.Micro** (Always Free) |
| Public IP | Assign |
| SSH key | Yeni oluştur, `.pem` dosyasını indir |

VM isimleri: `db-vm`, `app-vm-1`, `app-vm-2`

---

## ADIM 5: DB VM Kurulumu (10 dk)

SSH ile bağlan:
```bash
ssh -i anahtar.pem opc@DB_VM_PUBLIC_IP
```

```bash
# Docker kur
sudo dnf install -y docker
sudo systemctl enable --now docker
sudo usermod -aG docker opc

# PostgreSQL başlat
sudo docker run -d --name postgres \
  -e POSTGRES_DB=ecommerce \
  -e POSTGRES_USER=ecommerce \
  -e POSTGRES_PASSWORD=GUCeLU_SIFRE_123 \
  -p 5432:5432 \
  --restart unless-stopped \
  postgres:15-alpine

# DB VM private IP'sini not al (Load Balancer ve app VM'ler bunu kullanacak)
hostname -I
# Örnek: 10.0.0.15
```

Security List'e **5432 portunu** sadece VCN içinden (10.0.0.0/16) aç.

---

## ADIM 6: App VM'lere Deploy (20 dk)

Her iki app VM'de (`app-vm-1`, `app-vm-2`):

```bash
ssh -i anahtar.pem opc@APP_VM_1_PUBLIC_IP

# Projeyi yükle (GitHub'a push ettiysen clone, yoksa scp ile kopyala)
sudo dnf install -y git docker
sudo systemctl enable --now docker
sudo usermod -aG docker opc
newgrp docker

git clone https://github.com/KULLANICI/cloud-native-ecommerce.git
cd cloud-native-ecommerce

# .env oluştur
cat > .env << 'EOF'
NODE_ENV=production
PORT=3000
DB_HOST=10.0.0.15
DB_PORT=5432
DB_NAME=ecommerce
DB_USER=ecommerce
DB_PASSWORD=GUCeLU_SIFRE_123
DB_SSL=false
EOF

# INSTANCE_ID farklı olsun (LB kanıtı için)
# app-vm-1'de:
echo "INSTANCE_ID=app-vm-1" >> .env
# app-vm-2'de:
echo "INSTANCE_ID=app-vm-2" >> .env

chmod +x scripts/deploy-vm.sh
./scripts/deploy-vm.sh
```

**Windows'tan dosya kopyalamak için (Git yoksa):**
```powershell
scp -i anahtar.pem -r d:\projects\cloud-native-ecommerce opc@APP_VM_IP:~/
```

---

## ADIM 7: Load Balancer (15 dk) — ÖDEVİN KRİTİK KISMI

1. **Networking → Load Balancers → Create Load Balancer**
2. **Load Balancer Type:** Flexible (Always Free bandwidth)
3. Visibility: Public
4. VCN: Oluşturduğun VCN
5. **Backend Set oluştur:**
   - Name: `api-backend`
   - Policy: **Round Robin** veya Least Connections
   - Health Check: HTTP port 3000, URL `/health`, interval 10s
6. **Backend servers ekle:**
   - app-vm-1 private IP:3000
   - app-vm-2 private IP:3000
7. **Listener ekle:**
   - Port 80, HTTP → api-backend

Load Balancer public IP'sini not al → `http://LB_PUBLIC_IP`

---

## ADIM 8: Test ve Kanıt (15 dk)

```bash
# Health check
curl http://LB_PUBLIC_IP/health

# Ürünler
curl http://LB_PUBLIC_IP/api/products

# Load balancer dağılımı (farklı instance'lar dönmeli)
for i in {1..10}; do curl -s http://LB_PUBLIC_IP/api/info; echo; done
```

**Ekran görüntüsü al:**
- [ ] Oracle Console: 3 VM running
- [ ] Load Balancer: 2 healthy backend
- [ ] Tarayıcı: E-ticaret sitesi açık
- [ ] Terminal: Farklı `instance` değerleri (api-1, api-2)

---

## ADIM 9: Rapor İçin Yazılacaklar

### Mimari
```
Kullanıcı → Oracle Load Balancer (port 80)
              ├── app-vm-1 (Express + Docker)
              └── app-vm-2 (Express + Docker)
                        ↓
                   db-vm (PostgreSQL)
```

### Karşılanan Gereksinimler
| Gereksinim | Çözüm |
|------------|-------|
| E-ticaret | Ürün, sepet, sipariş API + web UI |
| Backend Node.js | Express.js |
| PostgreSQL | db-vm üzerinde |
| Load Balancer | Oracle Cloud LB (Always Free) |
| Auto Scaling | Manuel 2 instance + LB dağıtımı* |
| DB güvenliği | Private IP, şifre, VCN firewall |
| Ölçeklenebilirlik | Stateless API, horizontal scaling |

*Always Free'de otomatik ASG yok; 2 instance + LB ödev gereksinimini karşılar.  
Raporda: "2 instance Load Balancer arkasında çalışmaktadır, trafik Round Robin ile dağıtılmaktadır" yaz.

---

## Lokal Test (Buluta geçmeden önce - Docker Desktop açık)

```powershell
cd d:\projects\cloud-native-ecommerce
docker compose up -d --build
# 2-3 dk bekle, sonra:
curl http://localhost:8080/health
curl http://localhost:8080/api/products
npm run load-test
```

Port **8080** = Nginx Load Balancer (2 API instance arkasında)

---

## Alternatif: AWS Free Tier (ALB ÜCRETSİZ DEĞİL)

AWS kullanmak istersen:
- EC2 t2.micro × 2 → ücretsiz (12 ay)
- RDS db.t3.micro → ücretsiz (12 ay)  
- **ALB → ~16$/ay ÜCRETLİ** ❌

AWS'de ALB yerine **nginx LB VM** kullan (1 ücretsiz EC2 nginx + 2 EC2 app) — mimari aynı, maliyet 0.

---

## İş Bitince Temizlik

Oracle Console'dan VM'leri ve Load Balancer'ı sil (Always Free limitlerini aşmamak için).
