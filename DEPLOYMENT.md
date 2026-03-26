# SIP NEXUS 生产部署方案

> 版本：v2.4.1 | 更新日期：2026-03-24 | 适用环境：企业内网 + 公网穿透

---

## 一、系统架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                    外网 Internet                             │
│   远程终端(TLS)  WebRTC浏览器(WSS)  H.323外网终端           │
└──────────────┬──────────────────────────────────────────────┘
               │ STUN/TURN (UDP 3478)
┌──────────────▼──────────────────────────────────────────────┐
│              DMZ 区 / 边界防火墙                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  SIP NEXUS 管理平台 (Node.js + React)  :3000         │   │
│  │  Kamailio SIP 代理服务器               :5060/:5061   │   │
│  │  RTPEngine 媒体中继                    :22222(UDP)   │   │
│  │  coturn STUN/TURN 服务器               :3478         │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────┬──────────────────────────────────────────────┘
               │ 内网 LAN (192.168.x.x)
┌──────────────▼──────────────────────────────────────────────┐
│              内网核心区                                      │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │  录播服务器集群  │  │  H.323 网守(GK) │                   │
│  │  5001-5005      │  │  GK-01/GK-02    │                   │
│  └─────────────────┘  └─────────────────┘                   │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │  MCU 多点控制   │  │  MySQL 数据库   │                   │
│  │  8003           │  │  :3306          │                   │
│  └─────────────────┘  └─────────────────┘                   │
│  内网终端 (1001-1010) 通过内网直连                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、硬件要求（生产环境）

> 生产环境通常采用硬件方式的刀片服务器，推荐以下配置：

| 角色 | 硬件规格 | 数量 | 备注 |
|------|---------|------|------|
| **SIP 信令服务器** | 刀片服务器 2U，8核 CPU，16GB RAM，SSD 100GB | 2台 | 主备热备 |
| **录播服务器** | 刀片服务器 4U，16核 CPU，64GB RAM，HDD 20TB RAID5 | 2台 | 主备 + 存储扩展 |
| **媒体中继(RTPEngine)** | 刀片服务器 2U，16核 CPU，32GB RAM，万兆网卡 | 2台 | 负载均衡 |
| **数据库服务器** | 刀片服务器 2U，8核 CPU，32GB RAM，SSD 500GB RAID1 | 2台 | 主从复制 |
| **STUN/TURN 服务器** | 刀片服务器 1U，4核 CPU，8GB RAM，公网双线 | 1台 | 需公网IP |
| **管理平台** | 刀片服务器 1U，4核 CPU，8GB RAM，SSD 100GB | 1台 | Web 控制台 |

**网络要求：**
- 内网带宽：万兆以太网（10GbE）
- 公网带宽：≥100Mbps（支持 50 路并发 H.264 1080p）
- 公网 IP：≥1 个静态 IP（STUN/TURN + SIP 注册）

---

## 三、软件栈

| 组件 | 版本 | 用途 |
|------|------|------|
| **Kamailio** | 5.7.x | SIP 代理/注册/路由 |
| **RTPEngine** | 11.x | 媒体流中继/NAT穿透 |
| **coturn** | 4.6.x | STUN/TURN 服务器 |
| **OpenH323 / Opalvoip** | 3.x | H.323 网守 |
| **Node.js** | 22.x | SIP NEXUS 管理平台后端 |
| **MySQL** | 8.0.x | 数据持久化 |
| **Nginx** | 1.25.x | 反向代理 / SSL 终止 |
| **Redis** | 7.x | 会话缓存 / 实时状态 |

---

## 四、部署步骤

### 4.1 系统初始化（Ubuntu 22.04 LTS）

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装基础依赖
sudo apt install -y curl wget git build-essential \
  mysql-server redis-server nginx certbot \
  python3-certbot-nginx

# 安装 Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pnpm
```

### 4.2 安装 Kamailio SIP 服务器

```bash
# 添加 Kamailio 官方源
wget -O- https://deb.kamailio.org/kamailiodebkey.gpg | sudo apt-key add -
echo "deb http://deb.kamailio.org/kamailio57 jammy main" | \
  sudo tee /etc/apt/sources.list.d/kamailio.list

sudo apt update
sudo apt install -y kamailio kamailio-mysql-modules \
  kamailio-tls-modules kamailio-websocket-modules \
  kamailio-utils-modules

# 配置 Kamailio 与 SIP NEXUS 数据库对接
sudo mysql -e "CREATE DATABASE kamailio;"
sudo mysql -e "GRANT ALL ON kamailio.* TO 'kamailio'@'localhost' IDENTIFIED BY 'KamPass2026!';"
```

**Kamailio 核心配置** (`/etc/kamailio/kamailio.cfg`):

```cfg
#!define WITH_MYSQL
#!define WITH_AUTH
#!define WITH_USRLOCDB
#!define WITH_NAT
#!define WITH_TLS
#!define WITH_WEBSOCKETS
#!define WITH_RTPENGINE

# SIP 监听端口
listen=udp:0.0.0.0:5060
listen=tcp:0.0.0.0:5060
listen=tls:0.0.0.0:5061
listen=ws:0.0.0.0:5062
listen=wss:0.0.0.0:5063

# RTPEngine 连接
modparam("rtpengine", "rtpengine_sock", "udp:127.0.0.1:22222")

# 数据库连接
modparam("db_mysql", "ping_interval", 300)
modparam("usrloc", "db_url", "mysql://kamailio:KamPass2026!@localhost/kamailio")
modparam("auth_db", "db_url", "mysql://kamailio:KamPass2026!@localhost/kamailio")
```

### 4.3 安装 RTPEngine 媒体中继

```bash
# 安装 RTPEngine
sudo apt install -y rtpengine

# 配置 /etc/rtpengine/rtpengine.conf
cat > /etc/rtpengine/rtpengine.conf << 'EOF'
[rtpengine]
interface = 0.0.0.0
listen-ng = 127.0.0.1:22222
port-min = 10000
port-max = 20000
log-level = 6
log-facility = daemon
EOF

sudo systemctl enable rtpengine && sudo systemctl start rtpengine
```

### 4.4 安装 coturn STUN/TURN 服务器

```bash
sudo apt install -y coturn

# 配置 /etc/turnserver.conf
cat > /etc/turnserver.conf << 'EOF'
listening-port=3478
tls-listening-port=5349
external-ip=115.190.186.60
realm=sip.nexus.local
server-name=sipnexus-turn
lt-cred-mech
user=sipnexus:TurnPass2026!
log-file=/var/log/turnserver.log
EOF

sudo systemctl enable coturn && sudo systemctl start coturn
```

### 4.5 部署 SIP NEXUS 管理平台

```bash
# 克隆项目（本地构建后上传）
cd /opt
git clone <your-repo> sip-dashboard
cd sip-dashboard

# 安装依赖
pnpm install

# 配置环境变量
cat > .env << 'EOF'
DATABASE_URL=mysql://sipnexus:SipPass2026!@localhost:3306/sipnexus
JWT_SECRET=<生成32位随机字符串>
NODE_ENV=production
PORT=3000
EOF

# 初始化数据库
pnpm db:push

# 写入种子数据
npx tsx seed.mjs
npx tsx seed-accounts.mjs

# 构建生产版本
pnpm build

# 使用 PM2 管理进程
sudo npm install -g pm2
pm2 start dist/index.js --name sip-nexus
pm2 save && pm2 startup
```

### 4.6 配置 Nginx 反向代理

```nginx
# /etc/nginx/sites-available/sip-nexus
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # SIP NEXUS 管理平台
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 五、防火墙端口规则

| 端口 | 协议 | 方向 | 用途 |
|------|------|------|------|
| 80, 443 | TCP | 入站 | Web 管理界面 (HTTPS) |
| 5060 | UDP/TCP | 入站 | SIP 信令（内外网） |
| 5061 | TCP | 入站 | SIP over TLS |
| 5062 | TCP | 入站 | SIP over WebSocket |
| 5063 | TCP | 入站 | SIP over WebSocket Secure |
| 1720 | TCP | 入站 | H.323 信令 |
| 1719 | UDP | 入站 | H.323 网守 RAS |
| 3478 | UDP/TCP | 入站 | STUN/TURN |
| 5349 | TCP | 入站 | STUN/TURN over TLS |
| 10000-20000 | UDP | 入站 | RTP 媒体流 |
| 22222 | UDP | 本地 | RTPEngine 控制（仅本机） |
| 3306 | TCP | 本地 | MySQL（仅内网） |

```bash
# UFW 防火墙配置
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 5060/udp
sudo ufw allow 5060/tcp
sudo ufw allow 5061/tcp
sudo ufw allow 5062/tcp
sudo ufw allow 5063/tcp
sudo ufw allow 1720/tcp
sudo ufw allow 1719/udp
sudo ufw allow 3478/udp
sudo ufw allow 3478/tcp
sudo ufw allow 5349/tcp
sudo ufw allow 10000:20000/udp
sudo ufw enable
```

---

## 六、SIP 账号清单（已创建）

| 分类 | 分机号段 | 数量 | 密码格式 | 传输协议 |
|------|---------|------|---------|---------|
| 视频会议终端 | 1001–1010 | 10 | `Sip@{分机号}` | UDP / TLS |
| 外网远程终端 | 2001–2005 | 5 | `Sip@{分机号}` | TLS |
| WebRTC 浏览器 | 3001–3005 | 5 | `Sip@{分机号}` | WSS |
| 录播服务器 | 5001–5005 | 5 | `Rec@{分机号}!` | TCP |
| 协议网关 | 8001–8005 | 5 | `Gw@{分机号}!` | UDP / TCP / TLS |
| **管理员** | **admin** | **1** | **admin123** | — |

> **安全提示**：生产环境部署后，请立即通过管理界面修改所有默认密码，并启用 TLS 加密传输。

---

## 七、生产部署可行性评估

### ✅ 当前平台（Manus）适合的场景

| 场景 | 适用性 | 说明 |
|------|--------|------|
| Web 管理界面 | **完全适用** | React + Node.js 已在平台运行 |
| 数据库持久化 | **完全适用** | MySQL 已接入，数据实时存储 |
| REST/tRPC API | **完全适用** | 所有 API 端点已就绪 |
| 实时监控仪表盘 | **完全适用** | 可通过 WebSocket 扩展 |

### ⚠️ 需要独立服务器的组件

| 组件 | 原因 | 部署方式 |
|------|------|---------|
| **Kamailio SIP 代理** | 需要 UDP 5060 端口，需要内核级网络访问 | 独立 Linux 服务器 |
| **RTPEngine** | 需要大量 UDP 端口（10000-20000），高带宽 | 独立服务器，万兆网卡 |
| **coturn STUN/TURN** | 需要公网 IP 直连，不能经过 HTTP 代理 | 独立公网服务器 |
| **H.323 网守** | 需要 UDP 1719 端口 | 独立服务器或虚拟机 |
| **录播存储** | 需要大容量本地磁盘（TB级） | NAS 或刀片服务器 |

### 推荐生产部署方案

**方案一：混合部署（推荐）**

```
Manus 平台 ─── Web 管理界面 + 数据库 + API
     │
     └── 通过 API 对接 ──► 独立 SIP 服务器集群
                           (Kamailio + RTPEngine + coturn)
```

**方案二：完全自建**

将 SIP NEXUS 管理平台导出代码，部署到企业内网刀片服务器，与 SIP 服务器同网段运行，实现零延迟内网通信。

---

## 八、快速验证测试

部署完成后，使用以下命令验证各组件状态：

```bash
# 验证 SIP 注册（使用 sipsak 工具）
sipsak -s sip:1001@your-server-ip -U -a Sip@1001

# 验证 STUN 服务
stunclient your-server-ip 3478

# 验证 Web 管理界面
curl -k https://115.190.186.60/api/trpc/server.info

# 验证数据库连接
mysql -u sipnexus -p -e "SELECT COUNT(*) FROM sip_accounts;" sipnexus

# 检查 Kamailio 状态
sudo kamctl status

# 检查 RTPEngine 状态
sudo systemctl status rtpengine

# 验证 SIP 注册（内网终端）
sipsak -s sip:1001@115.190.186.60 -U -a Sip@1001

# 验证 STUN 服务
stunclient 115.190.186.60 3478
```

---

*文档由 SIP NEXUS 系统自动生成 | 如需技术支持，请联系系统管理员*
