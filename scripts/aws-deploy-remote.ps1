#Requires -Version 5.1
# Windows'tan tek komutla EC2'de deploy
param(
    [string]$PemPath = "C:\Users\NUR\Downloads\cardiocloud-key.pem",
    [string]$Ec2Ip = "54.89.78.190",
    [string]$User = "ubuntu"
)

Write-Host "=== EC2 Deploy (uzaktan) ===" -ForegroundColor Cyan
Write-Host "Bu komut Windows'ta calisir. SSH icinde bir sey yazma." -ForegroundColor Yellow

$RemoteCmd = "cd ~/ecommerce && sed -i 's/\r$//' scripts/*.sh && chmod +x scripts/aws-ec2-setup-ubuntu.sh && ./scripts/aws-ec2-setup-ubuntu.sh"

ssh -i $PemPath "${User}@${Ec2Ip}" $RemoteCmd

Write-Host "`nTest: http://$Ec2Ip/" -ForegroundColor Green
