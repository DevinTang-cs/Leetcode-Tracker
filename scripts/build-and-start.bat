@echo off
setlocal
cd /d "%~dp0.."
echo 正在构建项目...
call npm run build
if errorlevel 1 (
  echo.
  echo 构建失败，服务未启动。仍可双击 start-tracker.bat 使用上一次构建的版本。
  pause
  exit /b 1
)
node "scripts\serve.mjs" --open
if errorlevel 1 pause
