param(
    [string]$Profile = "production",
    [string]$Message = ""
)

$ErrorActionPreference = "Continue"

# ============================================
# Validar mensagem
# ============================================
if ([string]::IsNullOrWhiteSpace($Message)) {
    Write-Host ""
    Write-Host "ERRO: Mensagem obrigatoria!" -ForegroundColor Red
    Write-Host "Uso: make remoteBuildAAB message='sua mensagem'"
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " EAS Remote Build - Android" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Profile : $Profile" -ForegroundColor Gray
Write-Host " Message : $Message" -ForegroundColor Gray
Write-Host ""

# ============================================
# [1/4] Garantir eas-cli atualizado
# ============================================
Write-Host ">>> [1/4] Atualizando eas-cli..." -ForegroundColor Cyan

npm uninstall -g eas-cli 2>&1 | Out-Null
npm install -g eas-cli@latest 2>&1 | Where-Object {
    $_ -notmatch "^npm warn" -and
    $_ -notmatch "^npm notice"
} | Write-Host

# Recarregar PATH
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH", "Machine") + ";" +
            [System.Environment]::GetEnvironmentVariable("PATH", "User")

# Localizar eas instalado - SEM operador ?.
$easCmd = Get-Command eas -ErrorAction SilentlyContinue
if ($easCmd) {
    $easPath = $easCmd.Source
} else {
    $easPath = $null
}

# Tentar via npm prefix se nao encontrou
if (-not $easPath) {
    $npmPrefix = (npm config get prefix).Trim()
    $candidates = @(
        "$npmPrefix\eas.cmd",
        "$npmPrefix\eas",
        "$npmPrefix\bin\eas"
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) {
            $easPath = $c
            break
        }
    }
}

if (-not $easPath) {
    Write-Host "ERRO: eas nao encontrado apos instalacao!" -ForegroundColor Red
    Write-Host "Tente manualmente: npm install -g eas-cli@latest" -ForegroundColor Yellow
    exit 1
}

# Verificar versao - SEM operador ?.
$rawVersion = & $easPath --version 2>&1
$filteredVersion = $rawVersion | Where-Object {
    $_ -notmatch "is now available|To upgrade|Proceeding|npm install|eas-cli@"
}
$firstVersion = $filteredVersion | Select-Object -First 1
if ($firstVersion) {
    $easVersion = $firstVersion.ToString().Trim()
} else {
    $easVersion = "desconhecida"
}

Write-Host " eas-cli : $easVersion" -ForegroundColor Green
Write-Host " path : $easPath" -ForegroundColor Gray

# ============================================
# [2/4] Verificar login EAS
# ============================================
Write-Host ">>> [2/4] Verificando autenticacao EAS..." -ForegroundColor Cyan

$whoamiRaw = & $easPath whoami 2>&1
$whoamiFiltered = $whoamiRaw | Where-Object {
    $_ -notmatch "is now available|To upgrade|Proceeding|npm install|eas-cli@|RemoteException|Accounts:|Role:" -and
    $_ -match "@"
}
$whoamiFirst = $whoamiFiltered | Select-Object -First 1
if ($whoamiFirst) {
    $whoamiClean = $whoamiFirst.ToString().Trim()
} else {
    $whoamiClean = ""
}

if ([string]::IsNullOrWhiteSpace($whoamiClean)) {
    Write-Host " Nao autenticado. Fazendo login..." -ForegroundColor Yellow
    & $easPath login
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERRO: Falha no login EAS!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host " Logado como: $whoamiClean" -ForegroundColor Green
}

# ============================================
# [3/4] Configurar ambiente
# ============================================
Write-Host ">>> [3/4] Configurando ambiente..." -ForegroundColor Cyan

$env:NODE_ENV           = "production"
$env:USE_LOCAL_ENV_FILE = "1"

Write-Host " NODE_ENV=production" -ForegroundColor Gray
Write-Host " USE_LOCAL_ENV_FILE=1" -ForegroundColor Gray

# ============================================
# [4/4] Executar build remoto
# ============================================
Write-Host ">>> [4/4] Enviando build para EAS..." -ForegroundColor Cyan
Write-Host ""

& $easPath build `
    --platform android `
    --profile $Profile `
    --message "$Message" `
    --non-interactive

$buildExitCode = $LASTEXITCODE

if ($buildExitCode -ne 0) {
    Write-Host ""
    Write-Host "ERRO: Build falhou com codigo $buildExitCode!" -ForegroundColor Red
    exit $buildExitCode
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host " Build enviado com sucesso!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Acompanhe em: https://expo.dev" -ForegroundColor Cyan
Write-Host ""