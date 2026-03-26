#=============================================================================
# SIP NEXUS Dashboard - Windows PowerShell 一键部署脚本
# 用法: 右键 -> 使用 PowerShell 运行，或在终端中执行:
#       powershell -ExecutionPolicy Bypass -File scripts\deploy-prod-win.ps1
#=============================================================================

$ErrorActionPreference = "Stop"

# ---- 配置区（按需修改）----
$PROD_HOST = "115.190.186.60"
$PROD_USER = "root"
$PROD_PASS = "1234561aA@"
$PROD_PATH = "/opt/sip-dashboard"
$PM2_APP_NAME = "sip-dashboard"
$PROD_APP_PORT = "8888"

Write-Host "╔══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   SIP NEXUS Dashboard - PowerShell 一键部署  ║" -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# 进入项目根目录
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
Set-Location $ProjectDir

# ---- 1. 本地构建 ----
Write-Host "[1/5] 本地构建生产版本..." -ForegroundColor Yellow
pnpm build
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 构建失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 构建完成" -ForegroundColor Green

# ---- 2. 打包部署文件 ----
Write-Host "[2/5] 打包部署文件..." -ForegroundColor Yellow
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$DeployPkg = "sip-dashboard-deploy-$Timestamp.tar.gz"
$TempPkg = Join-Path $env:TEMP $DeployPkg

tar czf $TempPkg dist package.json pnpm-lock.yaml drizzle start.sh --exclude=node_modules --exclude=.env --exclude=.git
$FileSize = (Get-Item $TempPkg).Length / 1MB
Write-Host ("✅ 打包完成: {0} ({1:N1} MB)" -f $DeployPkg, $FileSize) -ForegroundColor Green

# ---- 3. 上传到服务器 ----
Write-Host "[3/5] 上传部署包到服务器 $PROD_HOST..." -ForegroundColor Yellow
Write-Host "提示: 如果提示输入密码，请输入: $PROD_PASS" -ForegroundColor Yellow
scp -o StrictHostKeyChecking=no $TempPkg "${PROD_USER}@${PROD_HOST}:${PROD_PATH}/${DeployPkg}"
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 上传失败。请确保已启用 OpenSSH 客户端:" -ForegroundColor Red
    Write-Host "   设置 -> 应用 -> 可选功能 -> 添加功能 -> OpenSSH 客户端" -ForegroundColor Yellow
    exit 1
}
Write-Host "✅ 上传完成" -ForegroundColor Green

# ---- 4. 远程部署 ----
Write-Host "[4/5] 远程部署中..." -ForegroundColor Yellow
$RemoteCmd = @"
set -e
cd $PROD_PATH
if [ -d dist ]; then cp -r dist dist-backup-$Timestamp; fi
tar xzf $DeployPkg --overwrite
rm -f $DeployPkg
npm install --production --force 2>&1 | tail -3
pm2 restart $PM2_APP_NAME
sleep 3
HTTP_CODE=`$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$PROD_APP_PORT/)
echo "HTTP Status: `$HTTP_CODE"
"@

ssh -o StrictHostKeyChecking=no "${PROD_USER}@${PROD_HOST}" $RemoteCmd
Write-Host "✅ 远程部署完成" -ForegroundColor Green

# ---- 5. 清理 ----
Write-Host "[5/5] 清理临时文件..." -ForegroundColor Yellow
Remove-Item $TempPkg -ErrorAction SilentlyContinue
Write-Host "✅ 清理完成" -ForegroundColor Green

Write-Host ""
Write-Host "╔══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   🎉 部署成功！                              ║" -ForegroundColor Cyan
Write-Host ("║   生产地址: http://{0}:{1}     ║" -f $PROD_HOST, $PROD_APP_PORT) -ForegroundColor Cyan
Write-Host "╚══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""
Read-Host "按回车键退出"
