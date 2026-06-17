#Requires -Version 5.1
param(
    [Parameter(Mandatory=$true)][string]$RdsHost,
    [Parameter(Mandatory=$true)][string]$RdsPassword,
    [string]$RdsUser = "postgres",
    [string]$RdsDb = "ecommerce",
    [string]$PemPath = "C:\Users\NUR\Downloads\cardiocloud-key.pem",
    [string]$Ec2Ip = "54.89.78.190"
)

Write-Host "=== RDS Deploy ===" -ForegroundColor Cyan

# .env icerigini EC2'de olustur
$EnvContent = @"
NODE_ENV=production
DB_HOST=$RdsHost
DB_PORT=5432
DB_NAME=$RdsDb
DB_USER=$RdsUser
DB_PASSWORD=$RdsPassword
DB_SSL=true
"@

Write-Host ".env dosyasi EC2'ye yaziliyor..." -ForegroundColor Yellow
$EnvContent | ssh -i $PemPath "ubuntu@${Ec2Ip}" "cat > ~/ecommerce/.env"

Write-Host "Deploy baslatiliyor..." -ForegroundColor Green
ssh -i $PemPath "ubuntu@${Ec2Ip}" "cd ~/ecommerce && sed -i 's/\r$//' scripts/*.sh && chmod +x scripts/aws-ec2-setup-rds.sh && ./scripts/aws-ec2-setup-rds.sh"

Write-Host "`nTest: http://${Ec2Ip}/" -ForegroundColor Green
