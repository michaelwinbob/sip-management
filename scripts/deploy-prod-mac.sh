#!/bin/bash
#=============================================================================
# SIP NEXUS Dashboard - Mac 一键部署到生产服务器脚本
# 用法: chmod +x scripts/deploy-prod-mac.sh && ./scripts/deploy-prod-mac.sh
#=============================================================================

set -e

# ---- 配置区（按需修改）----
PROD_HOST="115.190.186.60"
PROD_USER="root"
PROD_PASS="1234561aA@"
PROD_PORT="22"
PROD_PATH="/opt/sip-dashboard"
PM2_APP_NAME="sip-dashboard"
PROD_APP_PORT="8888"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}╔══════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   SIP NEXUS Dashboard - 一键部署到生产服务器  ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════╝${NC}"
echo ""

# 进入项目根目录
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

# ---- 1. 本地构建 ----
echo -e "${YELLOW}[1/6] 本地构建生产版本...${NC}"
pnpm build
echo -e "${GREEN}✅ 构建完成${NC}"

# ---- 2. 打包部署文件 ----
echo -e "${YELLOW}[2/6] 打包部署文件...${NC}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DEPLOY_PKG="sip-dashboard-deploy-${TIMESTAMP}.tar.gz"

tar czf "/tmp/${DEPLOY_PKG}" \
    dist/ \
    package.json \
    pnpm-lock.yaml \
    drizzle/ \
    start.sh \
    --exclude='node_modules' \
    --exclude='.env' \
    --exclude='.git' \
    2>/dev/null || true

FILESIZE=$(du -h "/tmp/${DEPLOY_PKG}" | cut -f1)
echo -e "${GREEN}✅ 打包完成: ${DEPLOY_PKG} (${FILESIZE})${NC}"

# ---- 3. 检查 sshpass ----
echo -e "${YELLOW}[3/6] 检查 SSH 工具...${NC}"
if ! command -v sshpass &> /dev/null; then
    echo -e "${YELLOW}⚠️  sshpass 未安装，正在安装...${NC}"
    if command -v brew &> /dev/null; then
        brew install hudochenkov/sshpass/sshpass
    else
        echo -e "${RED}❌ 请先安装 Homebrew: https://brew.sh${NC}"
        echo -e "${YELLOW}或者手动上传: scp /tmp/${DEPLOY_PKG} ${PROD_USER}@${PROD_HOST}:${PROD_PATH}/${NC}"
        exit 1
    fi
fi
echo -e "${GREEN}✅ SSH 工具就绪${NC}"

# ---- 4. 上传到服务器 ----
echo -e "${YELLOW}[4/6] 上传部署包到服务器 ${PROD_HOST}...${NC}"
sshpass -p "${PROD_PASS}" scp -o StrictHostKeyChecking=no \
    "/tmp/${DEPLOY_PKG}" \
    "${PROD_USER}@${PROD_HOST}:${PROD_PATH}/${DEPLOY_PKG}"
echo -e "${GREEN}✅ 上传完成${NC}"

# ---- 5. 远程部署 ----
echo -e "${YELLOW}[5/6] 远程部署中...${NC}"
sshpass -p "${PROD_PASS}" ssh -o StrictHostKeyChecking=no \
    "${PROD_USER}@${PROD_HOST}" << REMOTE_EOF
set -e
cd ${PROD_PATH}

# 备份当前版本
if [ -d "dist" ]; then
    BACKUP_NAME="dist-backup-${TIMESTAMP}"
    cp -r dist "\${BACKUP_NAME}"
    echo "已备份当前版本到 \${BACKUP_NAME}"
fi

# 解压新版本
tar xzf "${DEPLOY_PKG}" --overwrite
rm -f "${DEPLOY_PKG}"

# 安装/更新依赖
npm install --production --force 2>&1 | tail -3

# 重启应用
pm2 restart ${PM2_APP_NAME} 2>/dev/null || pm2 start dist/index.js --name ${PM2_APP_NAME}
sleep 3

# 验证
HTTP_CODE=\$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:${PROD_APP_PORT}/)
if [ "\${HTTP_CODE}" = "200" ]; then
    echo "✅ 应用启动成功 (HTTP \${HTTP_CODE})"
else
    echo "⚠️  应用返回 HTTP \${HTTP_CODE}，请检查日志: pm2 logs ${PM2_APP_NAME}"
fi
REMOTE_EOF

echo -e "${GREEN}✅ 远程部署完成${NC}"

# ---- 6. 清理 ----
echo -e "${YELLOW}[6/6] 清理临时文件...${NC}"
rm -f "/tmp/${DEPLOY_PKG}"
echo -e "${GREEN}✅ 清理完成${NC}"

echo ""
echo -e "${BLUE}╔══════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   🎉 部署成功！                              ║${NC}"
echo -e "${BLUE}║   生产地址: http://${PROD_HOST}:${PROD_APP_PORT}     ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════╝${NC}"
