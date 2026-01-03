@echo off
echo Starting Kafka only...

echo.
echo Starting Zookeeper...
start "Zookeeper" cmd /k "cd /d C:\kafka && bin\windows\zookeeper-server-start.bat config\zookeeper.properties"

echo.
echo Waiting for Zookeeper to start...
timeout /t 10 /nobreak >nul

echo.
echo Starting Kafka...
start "Kafka" cmd /k "cd /d C:\kafka && bin\windows\kafka-server-start.bat config\server.properties"

echo.
echo Kafka services started successfully!
pause