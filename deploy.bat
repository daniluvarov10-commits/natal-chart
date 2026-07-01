@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo  Публикация на GitHub Pages
echo  ==========================
echo.

gh auth status >nul 2>&1
if errorlevel 1 (
  echo  [!] Сначала войдите в GitHub:
  echo      gh auth login
  echo.
  pause
  exit /b 1
)

git rev-parse --git-dir >nul 2>&1
if errorlevel 1 (
  echo  Инициализация git...
  git init -b main
)

git add .
git diff --cached --quiet
if errorlevel 1 (
  git commit -m "Natal chart PWA for GitHub Pages"
) else (
  echo  Нет новых изменений для коммита.
)

gh repo view >nul 2>&1
if errorlevel 1 (
  echo  Создаю репозиторий natal-chart...
  gh repo create natal-chart --public --source=. --remote=origin --push
) else (
  echo  Отправка на GitHub...
  git push -u origin main
)

for /f "delims=" %%o in ('gh api user -q .login') do set OWNER=%%o

echo.
echo  ========================================
echo  Сайт будет доступен через 1-2 минуты:
echo  https://%OWNER%.github.io/natal-chart/
echo  ========================================
echo.
echo  Установка на телефон:
echo  iPhone  - Safari - Поделиться - На экран Домой
echo  Android - Chrome - Установить приложение
echo.
pause
