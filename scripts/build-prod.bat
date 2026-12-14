@echo off
echo ========================================
echo  Gerando APK de PRODUCAO
echo ========================================
REM Limpar variaveis que interferem de outros projetos
set JAVA_OPTS=
set "javax.net.ssl.trustStore="
set "javax.net.ssl.trustStorePassword="
set "javax.net.ssl.trustStoreType="
set "javax.net.ssl.keyStore="
set "javax.net.ssl.keyStorePassword="
REM Define NODE_ENV
set NODE_ENV=production
REM Navegar para android
cd ..
cd android
REM ============================================
REM Limpar cache .cxx ANTES do gradlew clean
REM (evita erro de CMake com diretorios antigos)
REM ============================================
echo Limpando cache CMake (.cxx)...
if exist app\.cxx (
    rmdir /s /q app\.cxx
    echo Cache .cxx removido.
) else (
    echo Nenhum cache .cxx encontrado. Continuando...
)
REM Limpar builds anteriores
echo Limpando builds anteriores...
call gradlew clean --no-daemon --no-build-cache
if %ERRORLEVEL% neq 0 (
    echo Erro ao executar clean!
    cd ..
    pause
    exit /b 1
)
REM Gerar APK de producao
echo Gerando APK de producao...
call gradlew assembleRelease --no-daemon
if %ERRORLEVEL% neq 0 (
    echo Erro ao gerar APK!
    cd ..
    pause
    exit /b 1
)
REM Verificar se foi gerado
if not exist app\build\outputs\apk\release\app-release.apk (
    echo Erro: APK nao foi gerado!
    cd ..
    pause
    exit /b 1
)
REM Copiar para raiz do projeto
echo Copiando APK para raiz do projeto...
copy app\build\outputs\apk\release\app-release.apk ..\app-prod.apk

cd ..

echo.
echo ========================================
echo  APK GERADO COM SUCESSO!
echo ========================================
echo Local: app-prod.apk
echo.
echo Para instalar no celular:
echo   adb install -r app-prod.apk
echo.
echo Depois de instalar, rode:
echo   npx expo start --dev-client
echo ========================================
pause