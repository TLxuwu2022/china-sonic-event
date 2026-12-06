@echo off
chcp 65001 >nul
title Publish site
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0??.ps1"
echo.
pause