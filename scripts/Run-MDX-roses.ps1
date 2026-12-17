# Run-MDX-roses.ps1 — комбайн в выделенном профиле Edge (порт CDP и доставка НЕ используются: канон clean2).
#Requires -Version 7.0
param(
    [switch]$AsTab,
    [string]$ProfileDir = '',
    [string]$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$EdgeCandidates = @(
    "${env:ProgramFiles}\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramW6432}\Microsoft\Edge\Application\msedge.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
)
$EdgePath = $EdgeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $EdgePath) { Write-Error "Не найден Edge: $($EdgeCandidates -join ', ')"; exit 1 }

if (-not $ProfileDir) {
    $known = @('C:\Users\An\serv6675\Edge_test_v21', 'C:\Users\An\serv6675\Edge_test_mdx-combine')  # канон: v21 = память
    $ProfileDir = $known | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $ProfileDir) { $ProfileDir = $known[0] }
}
if (-not (Test-Path $ProfileDir)) {
    New-Item -ItemType Directory -Path $ProfileDir -Force | Out-Null
    Write-Host "[INFO] Создан новый профиль: $ProfileDir" -ForegroundColor Yellow
}

$url = 'file:///' + ($ProjectRoot.Replace('\', '/') + '/src/mdx-combine.html')
$edgeArgs = @(
    "--user-data-dir=$ProfileDir",
    '--no-first-run',
    '--no-default-browser-check',
    '--start-maximized',
    '--disable-session-crashed-bubble',
    $url
)
Write-Host "Комбайн открывается в выделенном профиле:" -ForegroundColor Green
Write-Host "- Профиль: $ProfileDir"
Write-Host "- Файл:    $url"
Write-Host "  Другой профиль: -ProfileDir `"путь`". Память (библиотеки, тема) живёт в профиле." -ForegroundColor DarkGray
if (-not $AsTab) { $edgeArgs += '--new-window' }
Start-Process -FilePath $EdgePath -ArgumentList $edgeArgs
