@echo off
setlocal
cd /d "%~dp0"

if not exist out mkdir out
echo Compiling MarketSimulator...
javac -d out src\MarketSimulator\*.java
if errorlevel 1 (
    echo Compilation failed.
    pause
    exit /b 1
)

echo Starting MarketSimulator Frontend...
start "" "http://127.0.0.1:8080"
java -cp out MarketSimulator.SimulatorServer 8080
endlocal
