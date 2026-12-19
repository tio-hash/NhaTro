@echo off
cd /d "%~dp0"
node app.cjs
if errorlevel 1 pause
