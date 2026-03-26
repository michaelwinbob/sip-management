@echo off
chcp 65001 >nul
REM =============================================================================
REM SIP NEXUS Dashboard - Windows 本地开发一键启动脚本
REM 用法: 双击运行 scripts\dev-start-win.bat
REM =============================================================================

echo ╔══════════════════════════════════════════════╗
echo ║   SIP NEXUS Dashboard - Windows 开发环境启动 ║
echo ╚══════════════════════════════════════════════╝
echo.

REM ---- 1. 检查 Node.js ----
echo [1/5] 检查 Node.js 环境...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js 未安装
    echo 请安装 Node.js 22.x:
    echo   https://nodejs.org/en/download/
    echo   或使用 winget: winget install OpenJS.NodeJS.LTS
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do echo ✅ Node.js %%i

REM ---- 2. 检查 pnpm ----
echo [2/5] 检查 pnpm 包管理器...
where pnpm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️  pnpm 未安装，正在安装...
    npm install -g pnpm
)
for /f "tokens=*" %%i in ('pnpm -v') do echo ✅ pnpm %%i

REM ---- 3. 进入项目目录 ----
cd /d "%~dp0\.."

REM ---- 4. 检查环境变量文件 ----
echo [3/5] 检查环境变量配置...
if not exist ".env" (
    echo ⚠️  .env 文件不存在，正在从模板创建...
    (
        echo # ============================================
        echo # SIP NEXUS Dashboard 本地开发环境变量
        echo # ============================================
        echo.
        echo # 数据库连接（指向生产服务器的 Kamailio 数据库）
        echo DATABASE_URL=mysql://kamailio:KamailioSip2024@115.190.186.60:3306/kamailio
        echo.
        echo # Kamailio 数据库（用于终端管理等功能）
        echo KAMAILIO_DB_HOST=115.190.186.60
        echo KAMAILIO_DB_PORT=3306
        echo KAMAILIO_DB_NAME=kamailio
        echo KAMAILIO_DB_USER=kamailio
        echo KAMAILIO_DB_PASS=KamailioSip2024!
        echo.
        echo # 应用配置
        echo PORT=3000
        echo NODE_ENV=development
        echo JWT_SECRET=SipNexusDashboard2024SecretKey!
        echo.
        echo # OAuth（本地开发可用占位符）
        echo OAUTH_SERVER_URL=https://api.manus.im
        echo VITE_OAUTH_PORTAL_URL=https://manus.im
        echo VITE_APP_ID=sip-dashboard
        echo OWNER_NAME=admin
        echo OWNER_OPEN_ID=admin
        echo.
        echo # Forge API（本地开发可用占位符）
        echo BUILT_IN_FORGE_API_URL=https://api.manus.im
        echo BUILT_IN_FORGE_API_KEY=placeholder
        echo VITE_FRONTEND_FORGE_API_KEY=placeholder
        echo VITE_FRONTEND_FORGE_API_URL=https://api.manus.im
    ) > .env
    echo ✅ .env 文件已创建
    echo 📝 请根据实际环境修改 .env 中的数据库连接信息
) else (
    echo ✅ .env 文件已存在
)

REM ---- 5. 安装依赖 ----
echo [4/5] 安装项目依赖...
if not exist "node_modules" (
    pnpm install
    echo ✅ 依赖安装完成
) else (
    echo ✅ 依赖已存在（如需更新请手动运行 pnpm install）
)

REM ---- 6. 启动开发服务器 ----
echo.
echo ╔══════════════════════════════════════════════╗
echo ║   🚀 启动开发服务器                          ║
echo ║   访问地址: http://localhost:3000             ║
echo ║   按 Ctrl+C 停止                             ║
echo ╚══════════════════════════════════════════════╝
echo.

pnpm dev
pause
