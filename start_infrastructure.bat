@echo off
echo Starting RevHub Infrastructure...
echo.

echo 1. Starting Consul (Service Discovery)...
start "Consul Agent" cmd /c "consul agent -dev -ui -client=0.0.0.0"
timeout /t 3

echo 2. Starting MySQL (if not running)...
net start mysql80 2>nul
if %errorlevel% neq 0 (
    echo MySQL service not found or already running
)

echo 3. Starting MongoDB (if not running)...
net start MongoDB 2>nul
if %errorlevel% neq 0 (
    echo MongoDB service not found or already running
)

echo 4. Starting Kafka (if available)...
if exist "start-kafka-only.bat" (
    call start-kafka-only.bat
) else (
    echo Kafka startup script not found - skipping
)

echo.
echo Infrastructure startup complete!
echo.
echo Services:
echo - Consul UI: http://localhost:8500
echo - MySQL: localhost:3306
echo - MongoDB: localhost:27017
echo.
echo You can now run: run_all_services.bat
pause