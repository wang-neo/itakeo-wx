@echo off
rem Start the itakeo-wx mirror (default port 8080) and open it in the default browser.
rem Usage: double-click, or:  start.bat 3000   (custom port)
cd /d "%~dp0"
set PORT=%1
if "%PORT%"=="" set PORT=8080
start "itakeo-wx-open" /min cmd /c "timeout /t 1 /nobreak >nul & start "" http://localhost:%PORT%/"
node server.js %PORT%
pause
