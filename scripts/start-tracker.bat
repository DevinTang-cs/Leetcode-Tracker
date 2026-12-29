@echo off
setlocal
cd /d "%~dp0.."
if not exist "dist\index.html" (
  echo 首次启动：正在构建项目...
  call npm run build
  if errorlevel 1 (
    echo.
    echo 构建失败，请检查上方错误信息。
    pause
    exit /b 1
  )
)
node "scripts\serve.mjs" --open
if errorlevel 1 pause
