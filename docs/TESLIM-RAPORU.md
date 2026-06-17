# Teslim Raporu Şablonu

## Proje: Cloud-Native E-Ticaret Platformu

**Öğrenci:** [Ad Soyad]  
**Tarih:** [Tarih]

---

## 1. Kullanılan Teknolojiler

| Katman | Teknoloji |
|--------|-----------|
| Backend | Node.js 20 + Express.js |
| Veritabanı | PostgreSQL 15 |
| Container | Docker |
| Load Balancer | Oracle Cloud Load Balancer (Always Free) |
| Bulut | Oracle Cloud Infrastructure |
| Compute | 2× VM.Standard.E2.1.Micro (Always Free) |

---

## 2. Mimari

```
[Kullanıcı] → [Load Balancer :80]
                  ├── app-vm-1 (Express/Docker :3000)
                  └── app-vm-2 (Express/Docker :3000)
                            ↓
                       [db-vm PostgreSQL :5432]
```

---

## 3. Karşılanan Gereksinimler

- [x] E-ticaret platformu (ürün, sepet, sipariş)
- [x] Backend: Node.js (Express)
- [x] Veritabanı: PostgreSQL
- [x] Bulut platformu: Oracle Cloud
- [x] Load Balancer ile trafik dağıtımı
- [x] 2 instance horizontal scaling
- [x] Veritabanı güvenliği (private IP, firewall, şifre)

---

## 4. API Endpoint'leri

| Method | URL | Açıklama |
|--------|-----|----------|
| GET | /health | Sağlık kontrolü |
| GET | /api/products | Ürün listesi |
| POST | /api/cart | Sepete ekle |
| POST | /api/orders | Sipariş oluştur |

---

## 5. Güvenlik Önlemleri

- PostgreSQL sadece VCN içinden erişilebilir (Security List)
- Güçlü DB şifresi, kodda saklanmıyor (.env)
- Helmet.js HTTP güvenlik header'ları
- Parametreli SQL sorguları (SQL injection koruması)

---

## 6. Test Sonuçları

**Health Check:**
```
curl http://[LB_IP]/health
→ {"status":"healthy","instance":"app-vm-1",...}
```

**Load Balancer Dağılımı:**
```
10 istek atıldı → app-vm-1: 5, app-vm-2: 5 (Round Robin)
```

---

## 7. Ekran Görüntüleri

1. Oracle Console - VM Instances
2. Load Balancer - Healthy Backends
3. Çalışan e-ticaret sitesi
4. Load test sonuçları

---

## 8. Sonuç

Proje, e-ticaret uygulamasını Load Balancer arkasında 2 instance ile çalıştırarak
horizontal scaling ve yük dağıtımını başarıyla gerçekleştirmiştir. Veritabanı
private ağda güvenli şekilde konumlandırılmıştır. Tüm kaynaklar Oracle Cloud
Always Free tier kullanılarak 0 TL maliyetle deploy edilmiştir.
