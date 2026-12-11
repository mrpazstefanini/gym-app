param()

$ErrorActionPreference = "Stop"

function Write-Step($n, $total, $msg) {
    Write-Host ""
    Write-Host ">>> [$n/$total] $msg" -ForegroundColor Cyan
}

# ============================================
# Funcao: matar todos os processos Gradle/Java
# ============================================
function Stop-GradleProcesses {
    Write-Host " Matando processos Java/Gradle ativos..." -ForegroundColor Yellow

    # Matar pelo nome do processo
    @("java", "javaw") | ForEach-Object {
        $procs = Get-Process -Name $_ -ErrorAction SilentlyContinue
        if ($procs) {
            $procs | ForEach-Object {
                Write-Host " Encerrando $($_.Name) PID $($_.Id)..." -ForegroundColor Gray
                try { $_.Kill() } catch {}
            }
            Start-Sleep -Seconds 2
        }
    }

    # Matar via Gradle wrapper se existir
    if (Test-Path "android\gradlew.bat") {
        Push-Location android
        try {
            Write-Host " Executando gradlew --stop..." -ForegroundColor Gray
            .\gradlew --stop 2>$null
        } catch {}
        Pop-Location
    }

    Start-Sleep -Seconds 2
}

# ============================================
# Funcao: remover com retry (aguarda processo soltar o arquivo)
# ============================================
function Remove-WithRetry {
    param(
        [string]$Path,
        [int]$MaxRetries = 5,
        [int]$DelaySeconds = 3
    )

    if (-not (Test-Path $Path)) {
        return
    }

    Write-Host " Removendo $Path..." -ForegroundColor Yellow

    for ($i = 1; $i -le $MaxRetries; $i++) {
        try {
            Remove-Item -Recurse -Force $Path -ErrorAction Stop
            Write-Host " OK: $Path removido" -ForegroundColor Green
            return
        } catch {
            if ($i -lt $MaxRetries) {
                Write-Host " Tentativa $i/$MaxRetries falhou. Aguardando $DelaySeconds segundos..." -ForegroundColor Yellow
                Start-Sleep -Seconds $DelaySeconds
            } else {
                Write-Host " AVISO: Nao foi possivel remover $Path" -ForegroundColor DarkYellow
                Write-Host " Erro: $($_.Exception.Message)" -ForegroundColor DarkYellow
                # Nao faz exit - continua o processo
            }
        }
    }
}

$TOTAL = 6

# ============================================
# [1/6] Fechar VS Code
# ============================================
Write-Step 1 $TOTAL "Fechando VS Code para liberar file locks..."
try { taskkill /F /IM Code.exe 2>$null } catch {}
Start-Sleep -Seconds 2

# ============================================
# [2/6] Parar TODOS os processos Gradle/Java
# ============================================
Write-Step 2 $TOTAL "Parando Gradle daemons e processos Java..."
Stop-GradleProcesses

# Verificar se ainda ha processos Java rodando
$remainingJava = Get-Process -Name "java", "javaw" -ErrorAction SilentlyContinue
if ($remainingJava) {
    Write-Host " AVISO: Ainda ha processos Java rodando:" -ForegroundColor Yellow
    $remainingJava | ForEach-Object {
        Write-Host " PID $($_.Id): $($_.Name) - $($_.MainWindowTitle)" -ForegroundColor Gray
    }
    Write-Host " Forcando encerramento..." -ForegroundColor Yellow
    taskkill /F /IM java.exe 2>$null
    taskkill /F /IM javaw.exe 2>$null
    Start-Sleep -Seconds 3
}

# ============================================
# [3/6] Remover build artifacts
# ============================================
Write-Step 3 $TOTAL "Removendo build artifacts antigos..."
@(
    "android\.gradle",
    "android\app\.cxx",
    "android\app\build",
    "android\build",
    "android",
    "ios"
) | ForEach-Object {
    Remove-WithRetry -Path $_
}

# ============================================
# [4/6] Limpar caches globais do Gradle
# ============================================
Write-Step 4 $TOTAL "Removendo caches corrompidos do Gradle..."

# Matar daemons de versoes especificas antes de deletar logs
$daemonDir = "$env:USERPROFILE\.gradle\daemon"
if (Test-Path $daemonDir) {
    # Pegar todos os PIDs dos daemons pelo arquivo daemon-*.pid
    Get-ChildItem "$daemonDir" -Recurse -Filter "*.pid" -ErrorAction SilentlyContinue |
        ForEach-Object {
            try {
                $pid = Get-Content $_.FullName -ErrorAction SilentlyContinue
                if ($pid -match '^\d+$') {
                    Write-Host " Encerrando daemon PID $pid..." -ForegroundColor Gray
                    taskkill /F /PID $pid 2>$null
                }
            } catch {}
        }
    Start-Sleep -Seconds 2
}

@(
    "$env:USERPROFILE\.gradle\caches\8.14.3",
    "$env:USERPROFILE\.gradle\caches\7.5.1",
    "$env:USERPROFILE\.gradle\kotlin-dsl",
    "$env:USERPROFILE\.gradle\daemon"
) | ForEach-Object {
    Remove-WithRetry -Path $_ -MaxRetries 5 -DelaySeconds 3
}

# ============================================
# [5/6] Selecionar NODE_ENV
# ============================================
Write-Step 5 $TOTAL "Configurando ambiente..."

$nodeEnv = ""
while ($nodeEnv -notin @("production", "development")) {
    $nodeEnv = Read-Host "Selecione NODE_ENV (production/development)"
    if ($nodeEnv -notin @("production", "development")) {
        Write-Host " Valor invalido. Digite 'production' ou 'development'." -ForegroundColor Red
    }
}

$env:NODE_ENV            = $nodeEnv
$env:USE_LOCAL_ENV_FILE  = "1"
Write-Host " NODE_ENV=$nodeEnv" -ForegroundColor Green

# ============================================
# [6/6] Executar prebuild
# ============================================
Write-Step 6 $TOTAL "Executando expo prebuild..."
npx expo prebuild --platform android --clean

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "ERRO: expo prebuild falhou!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host " Prebuild concluido com sucesso!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host " Proximos passos:"
Write-Host " make build-dev - gerar APK de desenvolvimento"
Write-Host " make start - iniciar Metro bundler"
Write-Host " code . - reabrir VS Code"
Write-Host ""