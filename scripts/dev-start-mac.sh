#!/bin/bash
#=============================================================================
# SIP NEXUS Dashboard - Mac 本地开发一键启动脚本
# 用法: chmod +x scripts/dev-start-mac.sh && ./scripts/dev-start-mac.sh
#=============================================================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔══════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   SIP NEXUS Dashboard - Mac 开发环境启动     ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════╝${NC}"
echo ""

# ---- 1. 检查 Node.js ----
echo -e "${YELLOW}[1/5] 检查 Node.js 环境...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js 未安装${NC}"
    echo "请安装 Node.js 22.x："
    echo "  brew install node@22"
    echo "  或访问 https://nodejs.org/en/download/"
    exit 1
fi
NODE_VER=$(node -v)
echo -e "${GREEN}✅ Node.js ${NODE_VER}${NC}"

# ---- 2. 检查 pnpm ----
echo -e "${YELLOW}[2/5] 检查 pnpm 包管理器...${NC}"
if ! command -v pnpm &> /dev/null; then
    echo -e "${YELLOW}⚠️  pnpm 未安装，正在安装...${NC}"
    npm install -g pnpm
fi
PNPM_VER=$(pnpm -v)
echo -e "${GREEN}✅ pnpm ${PNPM_VER}${NC}"

# ---- 3. 检查环境变量文件 ----
echo -e "${YELLOW}[3/5] 检查环境变量配置...${NC}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  .env 文件不存在，正在从模板创建...${NC}"
    cat > .env << 'ENVEOF'
# ============================================
# SIP NEXUS Dashboard 本地开发环境变量
# ============================================

# 数据库连接（指向生产服务器的 Kamailio 数据库）
DATABASE_URL=mysql://kamailio:KamailioSip2024@115.190.186.60:3306/kamailio

# Kamailio 数据库（用于终端管理等功能）
KAMAILIO_DB_HOST=115.190.186.60
KAMAILIO_DB_PORT=3306
KAMAILIO_DB_NAME=kamailio
KAMAILIO_DB_USER=kamailio
KAMAILIO_DB_PASS=KamailioSip2024!

# 应用配置
PORT=3000
NODE_ENV=development
JWT_SECRET=SipNexusDashboard2024SecretKey!

# OAuth（本地开发可用占位符）
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im
VITE_APP_ID=sip-dashboard
OWNER_NAME=admin
OWNER_OPEN_ID=admin

# Forge API（本地开发可用占位符）
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=placeholder
VITE_FRONTEND_FORGE_API_KEY=placeholder
VITE_FRONTEND_FORGE_API_URL=https://api.manus.im
ENVEOF
    echo -e "${GREEN}✅ .env 文件已创建${NC}"
    echo -e "${YELLOW}📝 请根据实际环境修改 .env 中的数据库连接信息${NC}"
else
    echo -e "${GREEN}✅ .env 文件已存在${NC}"
fi

# ---- 4. 安装依赖 ----
echo -e "${YELLOW}[4/5] 安装项目依赖...${NC}"
if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules" ]; then
    pnpm install
    echo -e "${GREEN}✅ 依赖安装完成${NC}"
else
    echo -e "${GREEN}✅ 依赖已是最新${NC}"
fi

# ---- 5. 启动开发服务器 ----
echo ""
echo -e "${BLUE}╔══════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   🚀 启动开发服务器                          ║${NC}"
echo -e "${BLUE}║   访问地址: http://localhost:3000             ║${NC}"
echo -e "${BLUE}║   按 Ctrl+C 停止                             ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════╝${NC}"
echo ""

pnpm dev
