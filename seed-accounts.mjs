// seed-accounts.mjs — 批量创建 SIP 服务账号
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const conn = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(conn);

const { sipAccounts } = await import("./drizzle/schema.ts");

console.log("🌱 批量创建 SIP 服务账号...\n");

const accounts = [
  // ── 视频会议终端 (1001-1020) ──────────────────────────────
  { extension: "1001", displayName: "会议室A-主席台", password: "Sip@1001", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.711", maxCalls: 10, natSupport: true, enabled: true, notes: "主会议室主席台终端" },
  { extension: "1002", displayName: "会议室A-参会方", password: "Sip@1002", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.711", maxCalls: 10, natSupport: true, enabled: true, notes: "主会议室参会方终端" },
  { extension: "1003", displayName: "会议室B-主席台", password: "Sip@1003", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.722", maxCalls: 10, natSupport: true, enabled: true, notes: "副会议室主席台终端" },
  { extension: "1004", displayName: "会议室B-参会方", password: "Sip@1004", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.722", maxCalls: 10, natSupport: true, enabled: true, notes: "副会议室参会方终端" },
  { extension: "1005", displayName: "大报告厅-主席台", password: "Sip@1005", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.265,G.711", maxCalls: 20, natSupport: false, enabled: true, notes: "大报告厅主席台" },
  { extension: "1006", displayName: "大报告厅-辅助", password: "Sip@1006", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.265,G.711", maxCalls: 20, natSupport: false, enabled: true, notes: "大报告厅辅助摄像" },
  { extension: "1007", displayName: "VIP室-终端", password: "Sip@1007", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.264,G.722", maxCalls: 5, natSupport: true, enabled: true, notes: "VIP 接待室终端（TLS加密）" },
  { extension: "1008", displayName: "培训室-终端", password: "Sip@1008", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.711", maxCalls: 10, natSupport: true, enabled: true, notes: "培训室视频终端" },
  { extension: "1009", displayName: "董事会议室", password: "Sip@1009", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.265,G.722", maxCalls: 5, natSupport: true, enabled: true, notes: "董事会议室（高清+TLS）" },
  { extension: "1010", displayName: "展示厅-终端", password: "Sip@1010", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.711", maxCalls: 5, natSupport: true, enabled: true, notes: "展示厅演示终端" },

  // ── 外网远程终端 (2001-2010) ──────────────────────────────
  { extension: "2001", displayName: "远程-北京分部", password: "Sip@2001", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.264,G.711", maxCalls: 5, natSupport: true, enabled: true, notes: "北京分部远程接入（外网NAT穿透）" },
  { extension: "2002", displayName: "远程-上海分部", password: "Sip@2002", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.264,G.711", maxCalls: 5, natSupport: true, enabled: true, notes: "上海分部远程接入" },
  { extension: "2003", displayName: "远程-广州分部", password: "Sip@2003", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.264,G.711", maxCalls: 5, natSupport: true, enabled: true, notes: "广州分部远程接入" },
  { extension: "2004", displayName: "远程-成都分部", password: "Sip@2004", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.264,G.711", maxCalls: 5, natSupport: true, enabled: true, notes: "成都分部远程接入" },
  { extension: "2005", displayName: "远程-海外节点", password: "Sip@2005", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.264,OPUS", maxCalls: 3, natSupport: true, enabled: true, notes: "海外远程节点（TURN中继）" },

  // ── WebRTC 浏览器客户端 (3001-3010) ───────────────────────
  { extension: "3001", displayName: "WebRTC-管理员", password: "Sip@3001", domain: "sip.nexus.local", type: "webrtc", transport: "WSS", codec: "VP8,OPUS", maxCalls: 5, natSupport: true, enabled: true, notes: "管理员 WebRTC 浏览器端" },
  { extension: "3002", displayName: "WebRTC-操作员A", password: "Sip@3002", domain: "sip.nexus.local", type: "webrtc", transport: "WSS", codec: "VP8,OPUS", maxCalls: 3, natSupport: true, enabled: true, notes: "操作员A WebRTC端" },
  { extension: "3003", displayName: "WebRTC-操作员B", password: "Sip@3003", domain: "sip.nexus.local", type: "webrtc", transport: "WSS", codec: "VP8,OPUS", maxCalls: 3, natSupport: true, enabled: true, notes: "操作员B WebRTC端" },
  { extension: "3004", displayName: "WebRTC-监控大屏", password: "Sip@3004", domain: "sip.nexus.local", type: "webrtc", transport: "WSS", codec: "H.264,OPUS", maxCalls: 10, natSupport: true, enabled: true, notes: "监控大屏 WebRTC 推流" },
  { extension: "3005", displayName: "WebRTC-移动端", password: "Sip@3005", domain: "sip.nexus.local", type: "webrtc", transport: "WSS", codec: "VP8,OPUS", maxCalls: 2, natSupport: true, enabled: true, notes: "移动端 WebRTC（手机/平板）" },

  // ── 录播服务器账号 (5001-5005) ────────────────────────────
  { extension: "5001", displayName: "录播服务器-主", password: "Rec@5001!", domain: "sip.nexus.local", type: "recording", transport: "TCP", codec: "H.264,H.265,G.711", maxCalls: 100, natSupport: false, enabled: true, notes: "主录播服务器（高并发录制）" },
  { extension: "5002", displayName: "录播服务器-备", password: "Rec@5002!", domain: "sip.nexus.local", type: "recording", transport: "TCP", codec: "H.264,H.265,G.711", maxCalls: 100, natSupport: false, enabled: true, notes: "备用录播服务器（主备切换）" },
  { extension: "5003", displayName: "录播-4K高清", password: "Rec@5003!", domain: "sip.nexus.local", type: "recording", transport: "TCP", codec: "H.265,G.722", maxCalls: 20, natSupport: false, enabled: true, notes: "4K高清录播专用服务器" },
  { extension: "5004", displayName: "录播-直播推流", password: "Rec@5004!", domain: "sip.nexus.local", type: "recording", transport: "TCP", codec: "H.264,AAC", maxCalls: 50, natSupport: false, enabled: true, notes: "直播推流录播（RTMP对接）" },
  { extension: "5005", displayName: "录播-点播服务", password: "Rec@5005!", domain: "sip.nexus.local", type: "recording", transport: "TCP", codec: "H.264,G.711", maxCalls: 30, natSupport: false, enabled: true, notes: "点播回放服务（HLS切片）" },

  // ── 网关账号 (8001-8005) ──────────────────────────────────
  { extension: "8001", displayName: "H.323-SIP网关", password: "Gw@8001!", domain: "sip.nexus.local", type: "gateway", transport: "UDP", codec: "H.264,G.711", maxCalls: 50, natSupport: false, enabled: true, h323Linked: "8001", notes: "H.323/SIP 协议互通网关" },
  { extension: "8002", displayName: "PSTN-SIP网关", password: "Gw@8002!", domain: "sip.nexus.local", type: "gateway", transport: "UDP", codec: "G.711,G.729", maxCalls: 30, natSupport: false, enabled: true, notes: "PSTN公网电话接入网关" },
  { extension: "8003", displayName: "MCU-级联网关", password: "Gw@8003!", domain: "sip.nexus.local", type: "gateway", transport: "TCP", codec: "H.264,H.265,G.711", maxCalls: 200, natSupport: false, enabled: true, notes: "MCU多点控制单元级联接口" },
  { extension: "8004", displayName: "第三方平台网关", password: "Gw@8004!", domain: "sip.nexus.local", type: "gateway", transport: "TLS", codec: "H.264,OPUS", maxCalls: 20, natSupport: true, enabled: true, notes: "对接第三方视频会议平台" },
  { extension: "8005", displayName: "应急指挥网关", password: "Gw@8005!", domain: "sip.nexus.local", type: "gateway", transport: "UDP", codec: "H.264,G.711", maxCalls: 100, natSupport: true, enabled: true, notes: "应急指挥系统专用网关" },
];

let created = 0, skipped = 0;
for (const acc of accounts) {
  try {
    await db.insert(sipAccounts).values(acc).onDuplicateKeyUpdate({ set: { displayName: sipAccounts.displayName, notes: sipAccounts.notes } });
    created++;
    console.log(`  ✅ ${acc.extension.padEnd(6)} ${acc.displayName.padEnd(20)} [${acc.type}] ${acc.transport}`);
  } catch (e) {
    skipped++;
    console.log(`  ⚠️  ${acc.extension} 跳过: ${e.message}`);
  }
}

console.log(`\n📊 账号创建完成：共 ${created} 个，跳过 ${skipped} 个`);
console.log("\n账号分类汇总：");
console.log("  视频会议终端 (1001-1010): 10 个");
console.log("  外网远程终端 (2001-2005):  5 个");
console.log("  WebRTC浏览器 (3001-3005):  5 个");
console.log("  录播服务器   (5001-5005):  5 个");
console.log("  网关账号     (8001-8005):  5 个");
console.log("\n管理员账号: admin / admin123");

await conn.end();
