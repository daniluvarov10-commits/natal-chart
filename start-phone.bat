@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  ═══════════════════════════════════════
echo   Натальная карта — сервер для телефона
echo  ═══════════════════════════════════════
echo.

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
  for /f "tokens=1" %%b in ("%%a") do (
    set IP=%%b
    goto :found
  )
)
:found
set IP=%IP: =%

echo  На компьютере:  http://localhost:8765
if defined IP echo  На телефоне:    http://%IP%:8765
echo.
echo  iPhone: Safari - Поделиться - На экран Домой
echo  Android: Chrome - Установить приложение
echo.
echo  Телефон и ПК должны быть в одной Wi-Fi сети!
echo  Нажмите Ctrl+C для остановки
echo.

py -m http.server 8765 --bind 0.0.0.0
