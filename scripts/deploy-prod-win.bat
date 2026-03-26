@echo off
chcp 65001 >nul
REM =============================================================================
REM SIP NEXUS Dashboard - Windows 一键部署到生产服务器脚本
REM 前置要求: 安装 Git Bash（自带 ssh/scp）或 OpenSSH
REM 用法: 双击运行 scripts\deploy-prod-win.bat
REM =============================================================================

REM ---- 配置区（按需修改）----
set PROD_HOST=115.190.186.60
set PROD_USER=root
set PROD_PATH=/opt/sip-dashboard
set PM2_APP_NAME=sip-dashboard
set PROD_APP_PORT=8888

echo ╔══════════════════════════════════════════════╗
echo ║   SIP NEXUS Dashboard - Windows 一键部署     ║
echo ╚══════════════════════════════════════════════╝
echo.

REM 进入项目根目录
cd /d "%~dp0\.."

REM ---- 1. 本地构建 ----
echo [1/5] 本地构建生产版本...
call pnpm build
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 构建失败，请检查错误
    pause
    exit /b 1
)
echo ✅ 构建完成

REM ---- 2. 打包部署文件 ----
echo [2/5] 打包部署文件...
set TIMESTAMP=%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set TIMESTAMP=%TIMESTAMP: =0%
set DEPLOY_PKG=sip-dashboard-deploy-%TIMESTAMP%.tar.gz

REM 使用 tar（Windows 10+ 内置）
tar czf "%TEMP%\%DEPLOY_PKG%" dist package.json pnpm-lock.yaml drizzle start.sh --exclude=node_modules --exclude=.env --exclude=.git
echo ✅ 打包完成: %DEPLOY_PKG%

REM ---- 3. 上传到服务器 ----
echo [3/5] 上传部署包到服务器 %PROD_HOST%...
echo 请在弹出的窗口中输入服务器密码: 1234561aA@
scp -o StrictHostKeyChecking=no "%TEMP%\%DEPLOY_PKG%" %PROD_USER%@%PROD_HOST%:%PROD_PATH%/%DEPLOY_PKG%
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 上传失败
    echo 提示: 如果没有 scp 命令，请安装 Git for Windows 或启用 OpenSSH
    pause
    exit /b 1
)
echo ✅ 上传完成

REM ---- 4. 远程部署 ----
echo [4/5] 远程部署中...
echo 请在弹出的窗口中输入服务器密码: 1234561aA@
ssh -o StrictHostKeyChecking=no %PROD_USER%@%PROD_HOST% "cd %PROD_PATH% && tar xzf %DEPLOY_PKG% --overwrite && rm -f %DEPLOY_PKG% && npm install --production --force 2>&1 | tail -3 && pm2 restart %PM2_APP_NAME% && sleep 3 && curl -s -o /dev/null -w 'HTTP: %%{http_code}\n' http://127.0.0.1:%PROD_APP_PORT%/"
echo ✅ 远程部署完成

REM ---- 5. 清理 ----
echo [5/5] 清理临时文件...
del "%TEMP%\%DEPLOY_PKG%" 2>nul
echo ✅ 清理完成

echo.
echo ╔══════════════════════════════════════════════╗
echo ║   🎉 部署成功！                              ║
echo ║   生产地址: http://%PROD_HOST%:%PROD_APP_PORT%        ║
echo ╚══════════════════════════════════════════════╝
echo.
pause
