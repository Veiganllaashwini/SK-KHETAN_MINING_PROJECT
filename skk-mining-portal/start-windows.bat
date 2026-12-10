@echo off
title SKK Mining Portal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this file again.
  start https://nodejs.org
  pause
  exit /b
)
if not exist node_modules (
  echo First start: downloading the parts the portal needs. This takes about a minute...
  call npm install --omit=dev
)
echo.
echo SKK Mining Portal is starting. Keep this window open while people use the portal.
echo Open http://localhost:3000 in your browser.
echo.
start "" http://localhost:3000
node --no-warnings=ExperimentalWarning server.js
pause
