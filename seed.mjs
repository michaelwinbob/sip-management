// seed.mjs — 初始化 SIP NEXUS 数据库种子数据
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const conn = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(conn);

// 动态导入 schema (TypeScript via tsx)
const schema = await import("./drizzle/schema.ts");
const {
  sipAccounts, sipRegistrations, callRecords, recordings,
  alerts, serverConfig, h323Endpoints, systemLogs,
} = schema;

console.log("🌱 开始写入种子数据...");

// ── SIP 账号 ──────────────────────────────────────────────────
await db.insert(sipAccounts).values([
  { extension: "1001", displayName: "会议室A", password: "pass1001", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.711", maxCalls: 10, natSupport: true, enabled: true, notes: "主会议室终端" },
  { extension: "1002", displayName: "会议室B", password: "pass1002", domain: "sip.nexus.local", type: "endpoint", transport: "UDP", codec: "H.264,G.711", maxCalls: 10, natSupport: true, enabled: true, notes: "副会议室终端" },
  { extension: "1003", displayName: "录播服务器01", password: "rec1003", domain: "sip.nexus.local", type: "recording", transport: "TCP", codec: "H.264,H.265", maxCalls: 50, natSupport: false, enabled: true, notes: "主录播服务器" },
  { extension: "1004", displayName: "外网终端-张三", password: "pass1004", domain: "sip.nexus.local", type: "endpoint", transport: "TLS", codec: "H.264,G.722", maxCalls: 5, natSupport: true, enabled: true, notes: "远程接入终端" },
  { extension: "1005", displayName: "WebRTC 客户端", password: "pass1005", domain: "sip.nexus.local", type: "webrtc", transport: "WSS", codec: "VP8,OPUS", maxCalls: 5, natSupport: true, enabled: true, notes: "浏览器 WebRTC" },
  { extension: "8001", displayName: "H.323 网关", password: "gw8001", domain: "sip.nexus.local", type: "gateway", transport: "UDP", codec: "H.264,G.711", maxCalls: 30, natSupport: false, enabled: true, h323Linked: "8001", notes: "H.323/SIP 互通网关" },
]).onDuplicateKeyUpdate({ set: { displayName: sipAccounts.displayName } });
console.log("✅ SIP 账号 6 条");

// ── SIP 注册状态 ──────────────────────────────────────────────
await db.insert(sipRegistrations).values([
  { extension: "1001", displayName: "会议室A", ipAddress: "192.168.1.101", port: 5060, transport: "UDP", userAgent: "Polycom RealPresence 3.8.1", status: "online", expires: 3600, callId: "abc123@192.168.1.101" },
  { extension: "1002", displayName: "会议室B", ipAddress: "192.168.1.102", port: 5060, transport: "UDP", userAgent: "Cisco TelePresence 9.15", status: "online", expires: 3600, callId: "def456@192.168.1.102" },
  { extension: "1003", displayName: "录播服务器01", ipAddress: "192.168.1.200", port: 5060, transport: "TCP", userAgent: "SIP NEXUS Recorder 2.4", status: "online", expires: 7200, callId: "rec001@192.168.1.200" },
  { extension: "1004", displayName: "外网终端-张三", ipAddress: "203.0.113.45", port: 5061, transport: "TLS", userAgent: "Linphone 5.2.0", status: "online", expires: 1800, callId: "ext001@203.0.113.45" },
  { extension: "1005", displayName: "WebRTC 客户端", ipAddress: "10.0.0.55", port: 443, transport: "WSS", userAgent: "Chrome/122.0 WebRTC", status: "offline", expires: 0, callId: null },
  { extension: "8001", displayName: "H.323 网关", ipAddress: "192.168.1.50", port: 5060, transport: "UDP", userAgent: "OpenH323 Gateway 2.3", status: "online", expires: 3600, callId: "gw001@192.168.1.50" },
]).onDuplicateKeyUpdate({ set: { status: sipRegistrations.status } });
console.log("✅ SIP 注册状态 6 条");

// ── 通话记录 ──────────────────────────────────────────────────
const now = new Date();
const calls = [];
for (let i = 0; i < 20; i++) {
  const start = new Date(now.getTime() - (i * 3600 + Math.random() * 1800) * 1000);
  const dur = Math.floor(300 + Math.random() * 3600);
  const end = new Date(start.getTime() + dur * 1000);
  calls.push({
    callId: `CALL-${Date.now()}-${i}`,
    caller: ["1001","1002","1004","8001"][i % 4],
    callee: ["1002","1003","1001","1004"][i % 4],
    direction: "internal",
    status: "completed",
    codec: ["H.264","H.265","G.711"][i % 3],
    durationSec: dur,
    startedAt: start,
    answeredAt: new Date(start.getTime() + 5000),
    endedAt: end,
    hasRecording: i % 3 === 0,
    natTraversal: i % 2 === 0,
    packetLoss: Math.random() * 0.5,
    jitterMs: Math.random() * 10,
  });
}
await db.insert(callRecords).values(calls);
console.log("✅ 通话记录 20 条");

// ── 录制文件 ──────────────────────────────────────────────────
// Check recordings schema fields
await db.insert(recordings).values([
  { callId: "CALL-REC-001", filename: "CALL-20260324-1001-1002.mp4", extension: "1001", fileSizeBytes: 524288000, durationSec: 3600, codec: "H.264" },
  { callId: "CALL-REC-002", filename: "CALL-20260324-1002-1003.mp4", extension: "1002", fileSizeBytes: 314572800, durationSec: 2160, codec: "H.265" },
  { callId: "CALL-REC-003", filename: "CALL-20260324-8001-1001.mp4", extension: "8001", fileSizeBytes: 0, durationSec: 0, codec: "H.264" },
]).onDuplicateKeyUpdate({ set: { filename: recordings.filename } });
console.log("✅ 录制文件 3 条");

// ── 告警 ──────────────────────────────────────────────────────
await db.insert(alerts).values([
  { level: "warning", category: "disk", title: "录制磁盘使用率偏高", message: "录制存储磁盘使用率已达 78%，建议清理旧录像文件或扩容", source: "monitor", acknowledged: false },
  { level: "info", category: "registration", title: "新终端注册成功", message: "WebRTC 客户端 1005 已成功注册", source: "kamailio", acknowledged: true },
  { level: "critical", category: "recording", title: "录制写入延迟告警", message: "录制服务器磁盘 I/O 延迟 >500ms，可能导致录制丢帧", source: "recorder", acknowledged: false },
  { level: "info", category: "network", title: "NAT 穿透成功", message: "外网终端 1004 通过 STUN 成功建立 RTP 连接", source: "rtpengine", acknowledged: true },
  { level: "warning", category: "network", title: "RTP 丢包率偏高", message: "会话 CALL-REC-003 丢包率 2.3%，超过阈值 2%", source: "rtpengine", acknowledged: false },
]).onDuplicateKeyUpdate({ set: { acknowledged: alerts.acknowledged } });
console.log("✅ 告警 5 条");

// ── 服务器配置 ────────────────────────────────────────────────
await db.insert(serverConfig).values([
  { key: "sip.port", value: "5060", description: "SIP 信令端口 (UDP/TCP)", category: "sip" },
  { key: "sip.tls.port", value: "5061", description: "SIP TLS 加密端口", category: "sip" },
  { key: "sip.domain", value: "sip.nexus.local", description: "SIP 服务域名", category: "sip" },
  { key: "h323.port", value: "1720", description: "H.323 信令端口", category: "h323" },
  { key: "h323.gk.port", value: "1719", description: "H.323 网守 RAS 端口", category: "h323" },
  { key: "rtp.port.min", value: "10000", description: "RTP 媒体端口最小值", category: "rtp" },
  { key: "rtp.port.max", value: "20000", description: "RTP 媒体端口最大值", category: "rtp" },
  { key: "stun.server", value: "stun.l.google.com", description: "STUN 服务器地址", category: "nat" },
  { key: "stun.port", value: "19302", description: "STUN 服务器端口", category: "nat" },
  { key: "recording.path", value: "/data/rec", description: "录制文件存储路径", category: "recording" },
  { key: "recording.format", value: "mp4", description: "录制文件格式", category: "recording" },
  { key: "recording.max.size.gb", value: "500", description: "录制存储最大容量 (GB)", category: "recording" },
]).onDuplicateKeyUpdate({ set: { value: serverConfig.value } });
console.log("✅ 服务器配置 12 条");

// ── H.323 终端 ────────────────────────────────────────────────
await db.insert(h323Endpoints).values([
  { alias: "8001", aliasType: "e164", ipAddress: "192.168.1.50", port: 1720, gatekeeperId: "GK-01", bandwidth: 4096, sipLinked: "8001", status: "online", enabled: true, notes: "H.323/SIP 互通网关" },
  { alias: "8002", aliasType: "e164", ipAddress: "192.168.1.51", port: 1720, gatekeeperId: "GK-01", bandwidth: 2048, sipLinked: null, status: "online", enabled: true, notes: "H.323 视频终端" },
  { alias: "conference-room-a", aliasType: "h323id", ipAddress: "192.168.1.101", port: 1720, gatekeeperId: "GK-01", bandwidth: 4096, sipLinked: "1001", status: "online", enabled: true, notes: "会议室A H.323 别名" },
  { alias: "8003", aliasType: "e164", ipAddress: "203.0.113.80", port: 1720, gatekeeperId: "GK-02", bandwidth: 1024, sipLinked: null, status: "offline", enabled: true, notes: "外网 H.323 终端" },
]).onDuplicateKeyUpdate({ set: { status: h323Endpoints.status } });
console.log("✅ H.323 终端 4 条");

// ── 系统日志 ──────────────────────────────────────────────────
const logEntries = [
  { level: "info", category: "SYSTEM", message: "SIP NEXUS 服务启动完成，版本 v2.4.1", source: "core" },
  { level: "sip", category: "SIP", message: "[REGISTER] 1001@192.168.1.101 注册成功，有效期 3600s", source: "kamailio" },
  { level: "sip", category: "SIP", message: "[REGISTER] 1002@192.168.1.102 注册成功，有效期 3600s", source: "kamailio" },
  { level: "sip", category: "SIP", message: "[REGISTER] 1003@192.168.1.200 注册成功，有效期 7200s", source: "kamailio" },
  { level: "info", category: "H323", message: "H.323 网守 GK-01 启动，监听端口 1719", source: "openh323" },
  { level: "info", category: "H323", message: "终端 8001 向 GK-01 注册成功", source: "openh323" },
  { level: "rtp", category: "RTP", message: "RTP 引擎启动，端口范围 10000-20000", source: "rtpengine" },
  { level: "rec", category: "REC", message: "录制服务启动，存储路径 /data/rec，可用空间 220GB", source: "recorder" },
  { level: "warn", category: "DISK", message: "录制磁盘使用率 78%，建议清理", source: "monitor" },
  { level: "sip", category: "SIP", message: "[INVITE] 1001 → 1002 发起呼叫，SDP 协商中", source: "kamailio" },
  { level: "rtp", category: "RTP", message: "CALL-REC-003 RTP 流建立，编解码 H.264 1920x1080", source: "rtpengine" },
  { level: "rec", category: "REC", message: "CALL-REC-003 开始录制 → /data/rec/CALL-20260324-8001-1001.mp4", source: "recorder" },
];
await db.insert(systemLogs).values(logEntries);
console.log("✅ 系统日志 12 条");

await conn.end();
console.log("\n🎉 种子数据写入完成！SIP NEXUS 数据库已就绪。");
