@echo off
title Flashy Mouse
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0FlashyMouse.ps1"
pause
