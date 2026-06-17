#Requires -Version 5.1
Write-Host "=== Cloud-Native E-Ticaret Baslat (Lokal) ===" -ForegroundColor Cyan

Set-Location $PSScriptRoot\..

try {
    docker info 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Docker calismiyor" }
} catch {
    Write-Host "HATA: Docker Desktop acik degil!" -ForegroundColor Red
    exit 1
}

docker compose up -d --build
Start-Sleep -Seconds 30

try {
    $health = Invoke-RestMethod "http://localhost:8080/health"
    Write-Host "OK: $($health.status) | $($health.instance)" -ForegroundColor Green
} catch {
    Write-Host "Henuz hazir degil, http://localhost:8080 dene" -ForegroundColor Yellow
}

Write-Host "Tarayici: http://localhost:8080" -ForegroundColor Cyan
