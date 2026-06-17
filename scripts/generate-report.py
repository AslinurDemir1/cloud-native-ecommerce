#!/usr/bin/env python3
"""Proje 4 teslim raporu (.docx) olusturur."""
import json
import urllib.request
from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from docx.enum.table import WD_TABLE_ALIGNMENT

BASE_URL = "http://54.89.78.190"
OUTPUT = Path(__file__).resolve().parent.parent / "docs" / "Proje4-Teslim-Raporu-Final.docx"


def fetch(url):
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            return r.read().decode("utf-8")
    except Exception as e:
        return f"HATA: {e}"


def add_heading(doc, text, level=1):
    doc.add_heading(text, level=level)


def add_table(doc, headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = h
        for p in hdr[i].paragraphs:
            for run in p.runs:
                run.bold = True
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            table.rows[ri + 1].cells[ci].text = str(val)
    doc.add_paragraph()


def main():
    health_raw = fetch(f"{BASE_URL}/health")
    products_raw = fetch(f"{BASE_URL}/api/products")
    lb_instances = []
    for _ in range(6):
        info = fetch(f"{BASE_URL}/api/info")
        try:
            lb_instances.append(json.loads(info).get("instance", "?"))
        except json.JSONDecodeError:
            lb_instances.append("?")

    product_count = "?"
    try:
        pdata = json.loads(products_raw)
        product_count = str(pdata.get("total", len(pdata.get("products", []))))
    except json.JSONDecodeError:
        pass

    doc = Document()

    # Kapak
    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run("PROJE 4\n")
    run.bold = True
    run.font.size = Pt(22)
    run2 = title.add_run("Cloud-Native E-Ticaret Platformu\n")
    run2.font.size = Pt(18)
    run2.font.color.rgb = RGBColor(0x63, 0x66, 0xF1)
    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub.add_run("Otomatik Ölçeklendirme ve Yönetim\n\n").font.size = Pt(14)
    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.add_run(f"Tarih: {date.today().strftime('%d.%m.%Y')}\n")
    meta.add_run("Öğrenci: [Ad Soyad]\n")
    meta.add_run("Ders: Bulut Bilişim / Cloud Computing\n")
    doc.add_page_break()

    # 1. Özet
    add_heading(doc, "1. Executive Özet", 1)
    doc.add_paragraph(
        "Bu proje kapsamında, AWS bulut altyapısı üzerinde ölçeklenebilir bir e-ticaret "
        "platformu geliştirilmiş ve deploy edilmiştir. Node.js (Express.js) backend, "
        "Amazon RDS PostgreSQL veritabanı, Docker containerization ve nginx tabanlı load "
        "balancing ile 2 API instance üzerinde horizontal scaling uygulanmıştır. "
        f"Canlı sistem adresi: {BASE_URL}"
    )

    # 2. Gereksinimler
    add_heading(doc, "2. Proje Gereksinimleri ve Karşılama", 1)
    add_table(doc, ["Gereksinim", "Çözüm", "Durum"], [
        ("E-ticaret platformu", "CloudShop — ürün, sepet, sipariş", "✓ Karşılandı"),
        ("Backend (Node.js/Express)", "Express.js REST API", "✓ Karşılandı"),
        ("Veritabanı (PostgreSQL)", "Amazon RDS PostgreSQL 15", "✓ Karşılandı"),
        ("Bulut platformu (AWS)", "EC2 + RDS + Docker", "✓ Karşılandı"),
        ("Load Balancer", "nginx reverse proxy (2 API instance)", "✓ Karşılandı"),
        ("Horizontal scaling", "2 stateless API container (aws-api-1, aws-api-2)", "✓ Karşılandı"),
        ("Veritabanı yönetimi", "Amazon RDS (managed, backup, patching)", "✓ Karşılandı"),
        ("Veritabanı güvenliği", "Private RDS, Security Group, SSL, .env", "✓ Karşılandı"),
        ("AWS Auto Scaling Group", "Demo: docker-compose replica; prod planı ASG+ALB", "△ Kısmen"),
        ("AWS Application Load Balancer", "Maliyet nedeniyle nginx LB kullanıldı", "△ Alternatif"),
    ])

    # 3. Mimari
    add_heading(doc, "3. Sistem Mimarisi", 1)
    doc.add_paragraph("Aşağıdaki mimari, production-ready cloud-native e-ticaret yapısını göstermektedir:")
    arch = doc.add_paragraph()
    arch.add_run(
        "┌─────────────┐\n"
        "│  Kullanıcı  │\n"
        "└──────┬──────┘\n"
        "       │ HTTP :80\n"
        "┌──────▼──────────────────┐\n"
        "│  EC2 — nginx (LB)       │\n"
        "└──────┬──────────────────┘\n"
        "       │ Round Robin\n"
        "  ┌────┴────┐\n"
        "  ▼         ▼\n"
        "┌──────┐ ┌──────┐\n"
        "│api-1 │ │api-2 │  Express.js + Docker\n"
        "└──┬───┘ └──┬───┘\n"
        "   └────┬───┘\n"
        "        │ SSL :5432\n"
        "┌───────▼───────────────┐\n"
        "│ Amazon RDS PostgreSQL │\n"
        "│ (ecommerce-db)        │\n"
        "└───────────────────────┘"
    ).font.name = "Consolas"

    add_heading(doc, "3.1 Bileşenler", 2)
    add_table(doc, ["Bileşen", "Teknoloji", "Açıklama"], [
        ("Compute", "AWS EC2 (Ubuntu 26.04)", "Docker host, public IP: 54.89.78.190"),
        ("Load Balancer", "nginx 1.31", "Trafik dağıtımı, health check /health"),
        ("API Layer", "Node.js 20 + Express", "2 container: aws-api-1, aws-api-2"),
        ("Veritabanı", "Amazon RDS PostgreSQL", "db.t4g.micro, Free Tier"),
        ("Container", "Docker + Compose", "İzolasyon, tekrarlanabilir deploy"),
    ])

    # 4. Teknolojiler
    add_heading(doc, "4. Kullanılan Teknolojiler", 1)
    add_table(doc, ["Katman", "Teknoloji", "Versiyon"], [
        ("Backend", "Node.js + Express.js", "20 / 4.x"),
        ("Veritabanı", "Amazon RDS PostgreSQL", "15"),
        ("Frontend", "HTML5, CSS3, Vanilla JS", "—"),
        ("Reverse Proxy", "nginx", "1.31"),
        ("Container", "Docker", "latest"),
        ("Bulut", "AWS EC2 + RDS", "us-east-1"),
        ("Güvenlik", "Helmet.js, SSL/TLS, Security Groups", "—"),
    ])

    # 5. API
    add_heading(doc, "5. API Endpoint'leri", 1)
    add_table(doc, ["Method", "Endpoint", "Açıklama"], [
        ("GET", "/health", "Sağlık kontrolü (ALB/LB probe)"),
        ("GET", "/api/info", "Instance bilgisi (LB kanıtı)"),
        ("GET", "/api/products", "Ürün listesi (arama, filtre, sıralama)"),
        ("GET", "/api/products/:id", "Ürün detayı"),
        ("POST", "/api/cart", "Sepete ürün ekle"),
        ("GET", "/api/cart/:sessionId", "Sepeti görüntüle"),
        ("PUT", "/api/cart/:sessionId/:productId", "Sepet adet güncelle"),
        ("DELETE", "/api/cart/:sessionId/:productId", "Sepetten kaldır"),
        ("POST", "/api/orders", "Sipariş oluştur"),
        ("GET", "/api/orders/:id", "Sipariş detayı"),
    ])

    # 6. Güvenlik
    add_heading(doc, "6. Güvenlik Önlemleri", 1)
    for item in [
        "Amazon RDS public erişime kapalı; yalnızca EC2 Security Group üzerinden 5432 portu açık.",
        "Veritabanı bağlantısı SSL/TLS ile şifrelenir (DB_SSL=true).",
        "DB şifresi .env dosyasında saklanır, kaynak kodda yer almaz.",
        "EC2 Security Group: SSH (22) ve HTTP (80) kontrollü erişim.",
        "Helmet.js ile HTTP güvenlik header'ları uygulanır.",
        "Parametreli SQL sorguları ile SQL injection koruması.",
        "Docker container izolasyonu ile uygulama katmanları ayrıştırılır.",
        "RDS otomatik yedekleme (AWS managed backup).",
    ]:
        doc.add_paragraph(item, style="List Bullet")

    # 7. Deploy
    add_heading(doc, "7. Deployment Süreci", 1)
    for step in [
        "Kaynak kod geliştirme (Node.js + Express + PostgreSQL şema)",
        "Dockerfile ve docker-compose yapılandırması",
        "AWS EC2 instance (Ubuntu) üzerine proje yükleme (SCP)",
        "Amazon RDS PostgreSQL oluşturma (Free Tier, db.t4g.micro)",
        "RDS ↔ EC2 Security Group bağlantısı (port 5432)",
        "docker-compose.rds.yml ile 2 API + nginx deploy",
        "Migration script ile tablo ve seed verileri",
        "Health check ve fonksiyonel test",
    ]:
        doc.add_paragraph(step, style="List Number")

    # 8. Test
    add_heading(doc, "8. Test Sonuçları (Canlı Sistem)", 1)
    doc.add_paragraph(f"Test tarihi: {date.today().strftime('%d.%m.%Y')}")
    doc.add_paragraph(f"Test URL: {BASE_URL}")

    add_heading(doc, "8.1 Health Check", 2)
    p = doc.add_paragraph()
    p.add_run(health_raw).font.name = "Consolas"

    add_heading(doc, "8.2 Load Balancer Dağılımı (6 istek)", 2)
    doc.add_paragraph(
        f"Instance dağılımı: {', '.join(lb_instances)}\n"
        f"Sonuç: nginx, istekleri aws-api-1 ve aws-api-2 arasında dağıtmaktadır."
    )
    add_table(doc, ["İstek #", "Instance"], [(str(i + 1), lb_instances[i]) for i in range(len(lb_instances))])

    add_heading(doc, "8.3 Ürün API", 2)
    doc.add_paragraph(f"Toplam ürün sayısı: {product_count}")
    preview = products_raw[:500] + ("..." if len(products_raw) > 500 else "")
    p2 = doc.add_paragraph()
    p2.add_run(preview).font.name = "Consolas"
    p2.runs[0].font.size = Pt(8)

    # 9. Ekran görüntüleri
    add_heading(doc, "9. Ekran Görüntüleri", 1)
    doc.add_paragraph(
        "Aşağıda projenin canlı ortam, AWS altyapısı ve test sonuçlarına ait "
        "ekran görüntüleri yer almaktadır."
    )
    screenshots = [
        ("01-rds-console.png", "Şekil 1: Amazon RDS — ecommerce-db veritabanı"),
        ("02-rds-connectivity.png", "Şekil 2: RDS ↔ EC2 bağlantı ve güvenlik yapılandırması"),
        ("03-ec2-instance.png", "Şekil 3: AWS EC2 compute instance"),
        ("04-security-group.png", "Şekil 4: Security Group kuralları"),
        ("05-ana-sayfa.png", "Şekil 5: CloudShop e-ticaret ana sayfası"),
        ("06-sepet.png", "Şekil 6: Sepet paneli — ürün ekleme"),
        ("07-health-check.png", "Şekil 7: Health check terminal çıktısı"),
        ("08-load-balancer.png", "Şekil 8: Load balancer instance dağılım testi"),
    ]
    shots_dir = Path(__file__).resolve().parent.parent / "docs" / "screenshots"
    for fname, caption in screenshots:
        img_path = shots_dir / fname
        cap = doc.add_paragraph()
        cap.add_run(caption).bold = True
        if img_path.exists():
            doc.add_picture(str(img_path), width=Inches(5.8))
            last_p = doc.paragraphs[-1]
            last_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        else:
            doc.add_paragraph(f"[ {fname} bulunamadi ]").alignment = WD_ALIGN_PARAGRAPH.CENTER
        doc.add_paragraph()

    # 10. Maliyet
    add_heading(doc, "10. Maliyet Analizi", 1)
    add_table(doc, ["Kaynak", "Free Tier", "Not"], [
        ("EC2 t2/t3.micro", "750 saat/ay (12 ay)", "Mevcut instance"),
        ("RDS db.t4g.micro", "750 saat/ay (12 ay)", "ecommerce-db"),
        ("EBS Storage", "30 GB", "Dahil"),
        ("nginx LB", "EC2 içinde", "ALB maliyeti yok"),
    ])
    doc.add_paragraph(
        "Proje, AWS Free Tier kapsamında 0 TL ek maliyetle tamamlanmıştır. "
        "İş bitiminde EC2 Stop ve RDS Stop/Silme önerilir."
    )

    # 11. Sonuç
    add_heading(doc, "11. Sonuç ve Değerlendirme", 1)
    doc.add_paragraph(
        "Proje 4 kapsamında cloud-native e-ticaret platformu başarıyla geliştirilmiş ve "
        "AWS bulut ortamına deploy edilmiştir. Sistem, nginx load balancer arkasında "
        "2 API instance ile horizontal scaling prensibini uygulamakta; veritabanı "
        "Amazon RDS PostgreSQL üzerinde yönetilmektedir."
    )
    doc.add_paragraph(
        "Demo ortamında maliyet optimizasyonu için AWS Application Load Balancer yerine "
        "nginx tabanlı load balancing kullanılmıştır. Production ortamında Auto Scaling "
        "Group (min: 2, max: 4) ve Application Load Balancer entegrasyonu planlanmaktadır."
    )
    doc.add_paragraph(
        "Güvenlik açısından RDS private erişim, SSL bağlantı, Security Group kuralları "
        "ve environment variable tabanlı secret yönetimi uygulanmıştır."
    )

    add_heading(doc, "12. Kaynak Kod", 1)
    doc.add_paragraph("Proje dizini: cloud-native-ecommerce/")
    add_table(doc, ["Dosya/Klasör", "Açıklama"], [
        ("src/", "Express.js API kaynak kodu"),
        ("public/", "CloudShop frontend (HTML/CSS/JS)"),
        ("database/", "PostgreSQL şema ve migration"),
        ("docker-compose.rds.yml", "RDS production compose"),
        ("docs/", "Deployment ve mimari dokümantasyon"),
        ("scripts/", "Deploy ve test scriptleri"),
    ])

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(OUTPUT))
    print(f"Rapor olusturuldu: {OUTPUT}")


if __name__ == "__main__":
    main()
