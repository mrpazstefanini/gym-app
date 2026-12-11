SHELL := powershell.exe
.SHELLFLAGS := -NoProfile -Command

############################################################################### Main
help:
	@cls
	@echo ""
	@echo "___________.__  __                                 _____ __________.___ "
	@echo "\_   _____/|__|/  |_  ____   ____   ______ ______ /  _  \\______   \   |"
	@echo " |    __)  |  \   __\/    \_/ __ \ /  ___//  ___//  /_\  \|     ___/   |"
	@echo " |     \   |  ||  | |   |  \  ___/ \___ \ \___ \/    |    \    |   |   |"
	@echo " \___  /   |__||__| |___|  /\___  >____  >____  >____|__  /____|   |___|"
	@echo "     \/                  \/     \/     \/     \/        \/              "
	@echo ""	
	@type $(MAKEFILE_LIST) | findstr /R "^[a-zA-Z_-]*:.*"

############################################################################### Project support
remoteAndroidBuildAPK: # make remoteAndroidBuildAPK message="something"
	@echo "Building the project remotely..."
	@npx eas-cli build -p android --profile preview --message "$(message)"

setNote20:
	@echo "Setting Node.js version to 20..."
	@setNode20

remoteBuildAAB:
	@powershell -NoProfile -ExecutionPolicy Bypass -File scripts/remote-build.ps1 -Profile production -Message "$(message)"

localBuildAAB:
	@echo "Building the project locally..."
	@cd android; ./gradlew assembleRelease

buildProduction:
	@echo "Building the project locally..."
	@npm run build:prod

buildDevelopment:
	@echo "Building the project locally..."
	@npm run build:dev

buildPreview:
	@echo "Building the project locally..."
	@npm run build:preview
	
dev:
	@echo " Configurando ADB tunnel..."
	@adb reverse tcp:8081 tcp:8081
	@adb reverse tcp:8082 tcp:8082
	@adb reverse tcp:19000 tcp:19000
	@adb reverse tcp:19001 tcp:19001
	@echo " Compilando e instalando..."
	@npx expo run:android --localhost

start:
	@echo " Configurando ADB tunnel..."
	@adb reverse tcp:8081 tcp:8081
	@adb reverse tcp:8082 tcp:8082
	@adb reverse tcp:19000 tcp:19000
	@adb reverse tcp:19001 tcp:19001
	@echo " Tunnel ativo"
	@echo " Iniciando Metro..."
	@npx expo start --dev-client --localhost

tunnel:
	@adb reverse tcp:8081 tcp:8081
	@adb reverse tcp:8082 tcp:8082
	@adb reverse tcp:19000 tcp:19000
	@adb reverse tcp:19001 tcp:19001
	@echo " Portas redirecionadas:"
	@adb reverse --list
	
devices:
	@adb devices

expoDoctor: # npx expo doctor
	@npx expo doctor

reactNativeDoctor: # npx react-native doctor
	@npx react-native doctor

runExpoGo:
	@npx expo start --tunnel

devRunReset:
	@npx expo start --tunnel --reset-cache

commit:
	@$$message = Read-Host "Enter commit message"; \
	git add .; \
	git commit -m "$$message"; \
	git push origin main

startDocker:
	@docker-compose up -d

killPort:
	@netstat -ano | findstr :3000	
	@for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do taskkill /PID %%a /F

format:
	@npm run format

clean:
	@if (Test-Path node_modules) { Remove-Item -Recurse -Force node_modules }
	@if (Test-Path package-lock.json) { Remove-Item -Force package-lock.json }

cleanAndroid: 
	@Remove-Item -Recurse -Force android\.gradle
	@Remove-Item -Recurse -Force android\app\.cxx
	@Remove-Item -Recurse -Force android\app\build
	@Remove-Item -Recurse -Force android\build
	
reset: # @Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process
	@make clean
	@npm install --legacy-peer-deps --force

logProduction:
	@echo "Log production"
	@adb logcat -v time AndroidRuntime:E ReactNativeJS:V ExpoModulesCore:V *:S

logErrorsByPackage:
	@adb logcat *:E | findstr /i "com.gymapp.android"

adbReset:
	@echo "Reset ADB"
	@adb kill-server; adb start-server

adbList:
	@echo "List ADB devices"
	@adb devices

logError:
	@echo "Log error"
	@adb logcat *:E | findstr /i "fatal exception error"

prebuild:
	@powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prebuild.ps1

build:
	@bash build-apk.bat

forceCloseEmulator:
	@echo "Force close emulator"
	@taskkill /F /IM qemu-system-x86_64.exe

removeAndroidFolder:
	@if (Test-Path android\.gradle) { Remove-Item -Recurse -Force android\.gradle }

startOnDevice:
	@adb reverse tcp:8081 tcp:8081;
	@adb reverse tcp:8097 tcp:8097;
	@set REACT_NATIVE_PACKAGER_HOSTNAME=localhost;
	@npx expo start --dev-client --localhost --reset-cache

removeAndroid:
	@powershell -Command "Set-Location android; if (Test-Path .gradle) { Remove-Item .gradle -Recurse -Force }; if (Test-Path build) { Remove-Item build -Recurse -Force }; if (Test-Path app\build) { Remove-Item app\build -Recurse -Force }"

clean-all:
	@powershell -Command "taskkill /F /IM node.exe 2>$$null; exit 0"
	@npm cache clean --force
	@powershell -Command "if (Test-Path node_modules) { Remove-Item node_modules -Recurse -Force }"
	@$(MAKE) removeAndroid
	@npm install

build-dev: 
	@Remove-Item -Recurse -Force android\app\build;
	@Remove-Item -Recurse -Force android\build;
	@reset;
	@./build-apk.bat

get-production-credentials:
	@npx eas-cli credentials --platform android

get-development-credentials:
	@cd android; ./gradlew signingReport

free-space:
	@cd C:\myProjects\gym-app\android .\gradlew --stop

# 2. Limpar caches Gradle globais (maior impacto: 5-15GB)
	@Write-Host "Limpando Gradle caches..."
	@Remove-Item -Recurse -Force "$env:USERPROFILE\.gradle\caches"        -ErrorAction SilentlyContinue
	@Remove-Item -Recurse -Force "$env:USERPROFILE\.gradle\daemon"        -ErrorAction SilentlyContinue
	@Remove-Item -Recurse -Force "$env:USERPROFILE\.gradle\wrapper\dists" -ErrorAction SilentlyContinue
	@Remove-Item -Recurse -Force "$env:USERPROFILE\.gradle\kotlin-dsl"    -ErrorAction SilentlyContinue

# 3. Limpar build artifacts do projeto
	@Write-Host "Limpando build artifacts..."
	@Remove-Item -Recurse -Force "C:\myProjects\gym-app\android\.gradle"   -ErrorAction SilentlyContinue
	@Remove-Item -Recurse -Force "C:\myProjects\gym-app\android\app\.cxx"  -ErrorAction SilentlyContinue
	@Remove-Item -Recurse -Force "C:\myProjects\gym-app\android\app\build" -ErrorAction SilentlyContinue
	@Remove-Item -Recurse -Force "C:\myProjects\gym-app\android\build"     -ErrorAction SilentlyContinue

# 4. Limpar node_modules builds intermediarios
	@Write-Host "Limpando node_modules build cache..."
	@Get-ChildItem "C:\myProjects\gym-app\node_modules" -Recurse -Directory -Filter "build" |
	    Where-Object { $_.FullName -match "\\android\\build$" } |
	    ForEach-Object { 
	        Write-Host "Removendo: $($_.FullName)"
	        Remove-Item -Recurse -Force $_.FullName -ErrorAction SilentlyContinue 
	    }

# 5. Limpar pasta Temp do Windows
	@Write-Host "Limpando Temp..."
	@Remove-Item -Recurse -Force "$env:TEMP\*" -ErrorAction SilentlyContinue

# 6. Limpar npm cache
	@npm cache clean --force

	@Write-Host "Limpeza concluida!"
	@Get-PSDrive C | Select-Object @{N='Free(GB)';E={[math]::Round($_.Free/1GB,1)}}