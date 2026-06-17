#Requires -Version 5.1
param(
    [Parameter(Mandatory=$true)][string]$PemPath,
    [Parameter(Mandatory=$true)][string]$Ec2Ip,
    [string]$User = "ubuntu"
)

$ProjectPath = Split-Path $PSScriptRoot -Parent
$RemoteName = "ecommerce"
$TempDir = Join-Path $env:TEMP "ecommerce-staging"

Write-Host "Gecici kopya (node_modules haric)..." -ForegroundColor Cyan
if (Test-Path $TempDir) { Remove-Item $TempDir -Recurse -Force }
New-Item -ItemType Directory -Path $TempDir | Out-Null
robocopy $ProjectPath $TempDir /E /XD node_modules .git /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null

Write-Host "EC2'de eski klasor temizleniyor (.env korunur)..." -ForegroundColor Yellow
ssh -i $PemPath "${User}@${Ec2Ip}" "if [ -f ~/$RemoteName/.env ]; then cp ~/$RemoteName/.env /tmp/ecommerce-env-backup; fi; rm -rf ~/$RemoteName && mkdir -p ~/$RemoteName; if [ -f /tmp/ecommerce-env-backup ]; then cp /tmp/ecommerce-env-backup ~/$RemoteName/.env; fi"

Write-Host "Yukleniyor -> ${User}@${Ec2Ip}:~/$RemoteName" -ForegroundColor Green
# Icerigi dogrudan hedef klasore yukle (ic ice klasor olmasin)
scp -i $PemPath -r "$TempDir\*" "${User}@${Ec2Ip}:~/$RemoteName/"

ssh -i $PemPath "${User}@${Ec2Ip}" "find ~/$RemoteName -name '*.sh' -exec sed -i 's/\r$//' {} \;"

Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "`nTamam!" -ForegroundColor Green
Write-Host "ssh -i `"$PemPath`" ${User}@${Ec2Ip}" -ForegroundColor Yellow
Write-Host "cd ~/$RemoteName && chmod +x scripts/aws-ec2-setup-ubuntu.sh && ./scripts/aws-ec2-setup-ubuntu.sh" -ForegroundColor Yellow
