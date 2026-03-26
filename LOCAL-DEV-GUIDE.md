# SIP NEXUS Dashboard - 本地开发与部署指南

> 版本：v2.5.0 | 更新日期：2026-03-25 | 适用平台：macOS / Windows

---

## 一、项目概览

SIP NEXUS Dashboard 是基于 React 19 + Express + tRPC 的 SIP 服务器管理控制台，用于管理 Kamailio SIP 代理服务器的终端注册、呼叫监控、诊断测试等功能。

**技术栈：**

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | React 19 + Tailwind CSS 4 + shadcn/ui | 响应式管理界面 |
| 后端 | Express 4 + tRPC 11 | 类型安全 API |
| 数据库 | MySQL 8.0（Drizzle ORM） | Kamailio 数据库直连 |
| 构建 | Vite 7 + esbuild | 快速构建 |
| 包管理 | pnpm | 高效依赖管理 |

---

## 二、环境要求

| 软件 | 最低版本 | 安装方式 |
|------|---------|---------|
| Node.js | 22.x | [nodejs.org](https://nodejs.org/) |
| pnpm | 10.x | `npm install -g pnpm` |
| Git | 2.x | 系统自带或 [git-scm.com](https://git-scm.com/) |

**Windows 额外要求（用于部署脚本）：**

OpenSSH 客户端需要启用。在 Windows 10/11 中，打开"设置 → 应用 → 可选功能 → 添加功能"，搜索并安装"OpenSSH 客户端"。

**macOS 额外要求（用于部署脚本）：**

需要安装 `sshpass`，通过 Homebrew 安装：`brew install hudochenkov/sshpass/sshpass`

---

## 三、一键启动本地开发

### macOS

```bash
# 首次运行需要赋予执行权限
chmod +x scripts/dev-start-mac.sh

# 一键启动
./scripts/dev-start-mac.sh
```

### Windows

直接双击运行 `scripts\dev-start-win.bat`，或在命令行中执行：

```cmd
scripts\dev-start-win.bat
```

### 脚本自动完成的工作

1. 检查 Node.js 和 pnpm 是否已安装
2. 如果 `.env` 不存在，自动从模板创建（需要手动修改数据库连接信息）
3. 自动安装项目依赖（`pnpm install`）
4. 启动开发服务器，访问 `http://localhost:3000`

### 手动启动（如果脚本不适用）

```bash
# 1. 克隆项目
git clone <repo-url> sip-dashboard
cd sip-dashboard

# 2. 创建环境变量文件
cp scripts/env-template.txt .env
# 编辑 .env，修改数据库连接信息

# 3. 安装依赖
pnpm install

# 4. 启动开发服务器
pnpm dev
```

---

## 四、环境变量说明

从 `scripts/env-template.txt` 复制为 `.env`，关键配置如下：

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `DATABASE_URL` | MySQL 连接字符串 | `mysql://kamailio:KamailioSip2024@115.190.186.60:3306/kamailio` |
| `KAMAILIO_DB_HOST` | Kamailio 数据库主机 | `115.190.186.60` |
| `KAMAILIO_DB_PORT` | Kamailio 数据库端口 | `3306` |
| `KAMAILIO_DB_NAME` | Kamailio 数据库名 | `kamailio` |
| `KAMAILIO_DB_USER` | Kamailio 数据库用户 | `kamailio` |
| `KAMAILIO_DB_PASS` | Kamailio 数据库密码 | `KamailioSip2024!` |
| `PORT` | 本地开发端口 | `3000` |
| `JWT_SECRET` | JWT 签名密钥 | 任意长字符串 |

如果数据库在本地，将 `115.190.186.60` 替换为 `127.0.0.1`。

---

## 五、项目结构

```
sip-dashboard/
├── client/                    # 前端代码
│   ├── src/
│   │   ├── pages/             # 页面组件
│   │   ├── components/        # 可复用组件
│   │   ├── contexts/          # React 上下文
│   │   ├── hooks/             # 自定义 Hooks
│   │   ├── lib/trpc.ts        # tRPC 客户端
│   │   ├── App.tsx            # 路由和布局
│   │   └── index.css          # 全局样式
│   └── index.html
├── server/                    # 后端代码
│   ├── _core/                 # 框架核心（勿修改）
│   ├── db.ts                  # 数据库查询
│   └── routers.ts             # tRPC 路由
├── drizzle/                   # 数据库 Schema
│   └── schema.ts
├── shared/                    # 前后端共享类型
├── scripts/                   # 开发和部署脚本
│   ├── dev-start-mac.sh       # Mac 一键开发启动
│   ├── dev-start-win.bat      # Windows 一键开发启动
│   ├── deploy-prod-mac.sh     # Mac 一键部署生产
│   ├── deploy-prod-win.bat    # Windows 一键部署生产
│   ├── deploy-prod-win.ps1    # Windows PowerShell 部署
│   └── env-template.txt       # 环境变量模板
├── dist/                      # 构建输出（自动生成）
├── package.json
└── start.sh                   # 生产启动脚本
```

---

## 六、开发工作流

### 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 启动开发服务器（热重载） |
| `pnpm build` | 构建生产版本 |
| `pnpm start` | 运行生产版本 |
| `pnpm check` | TypeScript 类型检查 |
| `pnpm test` | 运行测试 |
| `pnpm db:push` | 同步数据库 Schema |
| `pnpm format` | 代码格式化 |

### 开发循环

1. 修改 `drizzle/schema.ts` 中的数据库表结构，运行 `pnpm db:push`
2. 在 `server/db.ts` 中添加数据库查询方法
3. 在 `server/routers.ts` 中添加 tRPC 路由
4. 在 `client/src/pages/` 中创建或修改页面，使用 `trpc.*.useQuery/useMutation` 调用后端
5. 运行 `pnpm test` 验证

---

## 七、一键部署到生产服务器

### macOS

```bash
chmod +x scripts/deploy-prod-mac.sh
./scripts/deploy-prod-mac.sh
```

### Windows（推荐 PowerShell）

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deploy-prod-win.ps1
```

或使用 CMD 批处理：

```cmd
scripts\deploy-prod-win.bat
```

### 部署脚本自动完成的工作

1. 在本地执行 `pnpm build` 构建生产版本
2. 将 `dist/`、`package.json`、`drizzle/`、`start.sh` 打包为 `.tar.gz`
3. 通过 SCP 上传到生产服务器 `115.190.186.60:/opt/sip-dashboard/`
4. 在服务器上解压、安装依赖、重启 PM2 进程
5. 验证 HTTP 200 响应
6. 清理临时文件

### 部署配置修改

如果生产服务器信息有变化，编辑脚本顶部的配置区：

```bash
PROD_HOST="115.190.186.60"    # 服务器 IP
PROD_USER="root"              # SSH 用户名
PROD_PASS="1234561aA@"        # SSH 密码
PROD_PATH="/opt/sip-dashboard" # 部署目录
PM2_APP_NAME="sip-dashboard"   # PM2 进程名
PROD_APP_PORT="8888"           # 应用端口
```

---

## 八、手动部署流程（不使用脚本）

如果一键脚本不适用，可以手动操作：

```bash
# 1. 本地构建
cd sip-dashboard
pnpm build

# 2. 打包（排除 node_modules 和 .env）
tar czf deploy.tar.gz dist/ package.json pnpm-lock.yaml drizzle/ start.sh

# 3. 上传到服务器
scp deploy.tar.gz root@115.190.186.60:/opt/sip-dashboard/

# 4. SSH 到服务器执行部署
ssh root@115.190.186.60
cd /opt/sip-dashboard

# 5. 备份当前版本
cp -r dist dist-backup-$(date +%Y%m%d)

# 6. 解压新版本
tar xzf deploy.tar.gz
rm deploy.tar.gz

# 7. 安装依赖
npm install --production --force

# 8. 重启应用
pm2 restart sip-dashboard

# 9. 验证
curl -s -o /dev/null -w "HTTP: %{http_code}\n" http://127.0.0.1:8888/
```

---

## 九、生产服务器信息

| 项目 | 值 |
|------|-----|
| 服务器 IP | 115.190.186.60 |
| 内网 IP | 192.168.10.83 |
| SSH 端口 | 22 |
| SSH 用户 | root |
| 部署目录 | /opt/sip-dashboard |
| 应用端口 | 8888 |
| PM2 进程名 | sip-dashboard |
| 数据库 | MySQL 127.0.0.1:3306/kamailio |
| Kamailio SIP | UDP 5060 |
| Asterisk PBX | UDP 5062 |
| RTP 端口范围 | UDP 10000-20000 |

---

## 十、故障排查

### 本地开发常见问题

**问题：`pnpm install` 失败**

确保 Node.js 版本 >= 22，运行 `node -v` 检查。如果版本过低，使用 nvm 管理版本：`nvm install 22 && nvm use 22`。

**问题：数据库连接失败**

确认 `.env` 中的 `DATABASE_URL` 指向正确的 MySQL 服务器，且该服务器允许远程连接。在生产服务器上检查：`mysql -u kamailio -p -h 127.0.0.1 kamailio`。

**问题：端口被占用**

修改 `.env` 中的 `PORT` 为其他端口，如 `PORT=3001`。

### 生产部署常见问题

**问题：PM2 进程反复重启**

查看错误日志：`pm2 logs sip-dashboard --lines 50`。常见原因是缺少依赖，运行 `npm install --production --force`。

**问题：HTTP 返回 000 或 502**

等待 5-10 秒后重试，应用可能还在启动中。如果持续失败，检查 `.env` 和 `start.sh` 中的环境变量是否正确。

**问题：SCP 上传超时**

网络不稳定时可以分段上传，或使用 rsync：`rsync -avz --progress dist/ root@115.190.186.60:/opt/sip-dashboard/dist/`。

---

*SIP NEXUS Dashboard 开发团队 | 2026-03-25*
