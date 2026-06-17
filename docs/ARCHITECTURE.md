# Mimari Dokümantasyon

## Bileşenler

### 1. Application Layer (Express.js)

- **Rol:** REST API, iş mantığı, istek yönlendirme
- **Port:** 3000
- **Health check:** `GET /health` → ALB target group health probe
- **Stateless:** Session verisi DB'de; horizontal scaling için uygun

### 2. Data Layer (PostgreSQL)

| Tablo | Açıklama |
|-------|----------|
| `products` | Ürün kataloğu, fiyat, stok |
| `cart_items` | Geçici sepet (session_id ile) |
| `orders` | Tamamlanan siparişler |
| `order_items` | Sipariş kalemleri |

### 3. Load Balancer (ALB)

- HTTP/HTTPS trafiğini dağıtır
- Unhealthy instance'ları devre dışı bırakır
- Sticky session gerekmez (stateless API)

### 4. Auto Scaling Group

**Scale-out tetikleyicileri:**
- CPU kullanımı > 70% (5 dakika)
- (Opsiyonel) ALB request count > 1000/dk

**Scale-in:**
- CPU < 30% (10 dakika)
- Min capacity: 2 (yük dengeleme kanıtı için)

### 5. Network (VPC)

```
VPC: 10.0.0.0/16
├── Public Subnet A:  10.0.1.0/24  (AZ-a) → ALB, NAT Gateway
├── Public Subnet B:  10.0.2.0/24  (AZ-b) → ALB
├── Private Subnet A: 10.0.10.0/24 (AZ-a) → EC2, RDS primary
└── Private Subnet B: 10.0.11.0/24 (AZ-b) → EC2, RDS standby
```

## Veri Akışı

1. Kullanıcı → ALB DNS
2. ALB → En az yüklü healthy EC2 instance
3. Express → PostgreSQL (connection pool)
4. Yanıt → Kullanıcı

## Ölçeklenebilirlik Prensipleri

- **Horizontal scaling:** Daha fazla EC2 instance ekle
- **Connection pooling:** `pg` pool max 10 bağlantı/instance
- **Read replica:** (İleri seviye) RDS read replica ürün listeleme için
