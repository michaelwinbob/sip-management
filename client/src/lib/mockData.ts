/* ============================================================
   Mock Data — SIP NEXUS Control Center
   ============================================================ */

// ── Types ──
export interface SipUser {
  id: string;
  extension: string;
  name: string;
  password: string;
  type: 'endpoint' | 'recorder' | 'gateway';
  status: 'online' | 'offline' | 'busy' | 'ringing';
  ip: string;
  port: number;
  protocol: 'UDP' | 'TCP' | 'TLS';
  codec: string[];
  lastSeen: string;
  registeredAt: string;
  callCount: number;
  nat: boolean;
}

export interface ActiveCall {
  id: string;
  from: string;
  to: string;
  duration: number;
  bitrate: number;
  packetLoss: number;
  jitter: number;
  streamType: 'audio' | 'video' | 'dual';
  recording: boolean;
  codec: string;
}

export interface RecordSession {
  id: string;
  callId: string;
  from: string;
  to: string;
  startTime: string;
  duration: number;
  fileSize: number;
  filePath: string;
  status: 'recording' | 'completed' | 'failed';
  streamType: 'audio' | 'video' | 'dual';
  codec: string;
  resolution?: string;
  bitrate: number;
}

export interface SystemMetrics {
  cpu: number;
  memory: number;
  memoryUsed: number;
  memoryTotal: number;
  diskUsed: number;
  diskTotal: number;
  uptime: number;
  totalCalls: number;
  successRate: number;
  activeConnections: number;
}

export interface NatConfig {
  enabled: boolean;
  publicIp: string;
  stunServer: string;
  stunPort: number;
  turnServer: string;
  turnPort: number;
  rtpPortMin: number;
  rtpPortMax: number;
  keepAliveInterval: number;
}

export interface NetworkInterface {
  name: string;
  ip: string;
  type: 'public' | 'private';
  status: 'up' | 'down';
  rxRate: number;
  txRate: number;
  rxBytes: number;
  txBytes: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'SIP' | 'RTP' | 'REC';
  module: string;
  message: string;
}

export interface CallChainStep {
  id: string;
  step: number;
  label: string;
  detail: string;
  status: 'success' | 'processing' | 'error' | 'pending';
  timestamp?: string;
  duration?: number;
}

export interface CallChainSession {
  id: string;
  callerName: string;
  callerExtension: string;
  callerIp: string;
  overallStatus: 'active' | 'ended' | 'failed';
  recording: boolean;
  streamType: 'audio' | 'video' | 'dual';
  recordFile?: string;
  steps: CallChainStep[];
}

// ── SIP Users ──
export const initialSipUsers: SipUser[] = [
  { id: '1', extension: '1001', name: '会议室 A', password: 'sip@1001', type: 'endpoint', status: 'online', ip: '192.168.1.101', port: 5060, protocol: 'UDP', codec: ['H.264', 'G.711'], lastSeen: '刚刚', registeredAt: '2026-03-24 08:12:33', callCount: 47, nat: false },
  { id: '2', extension: '1002', name: '会议室 B', password: 'sip@1002', type: 'endpoint', status: 'busy', ip: '192.168.1.102', port: 5060, protocol: 'UDP', codec: ['H.264', 'H.265', 'G.722'], lastSeen: '通话中', registeredAt: '2026-03-24 08:15:11', callCount: 32, nat: false },
  { id: '3', extension: '1003', name: '行政楼 C', password: 'sip@1003', type: 'endpoint', status: 'online', ip: '10.0.0.103', port: 5060, protocol: 'UDP', codec: ['H.264', 'G.711'], lastSeen: '2分钟前', registeredAt: '2026-03-24 08:20:05', callCount: 18, nat: true },
  { id: '4', extension: '1004', name: '外网终端 D', password: 'sip@1004', type: 'endpoint', status: 'offline', ip: '-', port: 5060, protocol: 'UDP', codec: ['H.264'], lastSeen: '3小时前', registeredAt: '-', callCount: 5, nat: true },
  { id: '5', extension: '2001', name: '录播服务器', password: 'rec@secure2001', type: 'recorder', status: 'online', ip: '192.168.1.200', port: 5060, protocol: 'UDP', codec: ['H.264', 'H.265', 'G.711', 'G.722', 'AAC'], lastSeen: '刚刚', registeredAt: '2026-03-24 07:00:00', callCount: 156, nat: false },
  { id: '6', extension: '3001', name: 'H.323 网关', password: 'gw@h323', type: 'gateway', status: 'online', ip: '192.168.1.10', port: 1720, protocol: 'TCP', codec: ['H.264', 'G.711'], lastSeen: '刚刚', registeredAt: '2026-03-24 07:00:00', callCount: 89, nat: false },
  { id: '7', extension: '1005', name: '移动端用户', password: 'sip@1005', type: 'endpoint', status: 'offline', ip: '-', port: 5060, protocol: 'TLS', codec: ['H.264', 'OPUS'], lastSeen: '1天前', registeredAt: '-', callCount: 2, nat: true },
];

// ── Active Calls ──
export const initialActiveCalls: ActiveCall[] = [
  { id: 'CALL-001', from: '1002', to: '2001', duration: 864, bitrate: 2048, packetLoss: 0.1, jitter: 2, streamType: 'dual', recording: true, codec: 'H.264/G.722' },
  { id: 'CALL-002', from: '1001', to: '1003', duration: 384, bitrate: 512, packetLoss: 0.0, jitter: 1, streamType: 'audio', recording: false, codec: 'G.711' },
];

// ── Recording Sessions ──
export const initialRecordSessions: RecordSession[] = [
  { id: 'REC-001', callId: 'CALL-20260324-001', from: '1002', to: '2001', startTime: '2026-03-24 09:00:00', duration: 864, fileSize: 0, filePath: '/data/rec/CALL-20260324-001.mp4', status: 'recording', streamType: 'dual', codec: 'H.264/AAC', resolution: '1920x1080', bitrate: 2048 },
  { id: 'REC-002', callId: 'CALL-20260324-002', from: '1001', to: '2001', startTime: '2026-03-24 08:30:00', duration: 3600, fileSize: 921, filePath: '/data/rec/CALL-20260324-002.mp4', status: 'completed', streamType: 'video', codec: 'H.264/G.711', resolution: '1280x720', bitrate: 1024 },
  { id: 'REC-003', callId: 'CALL-20260323-015', from: '1003', to: '2001', startTime: '2026-03-23 14:00:00', duration: 7200, fileSize: 1843, filePath: '/data/rec/CALL-20260323-015.mp4', status: 'completed', streamType: 'dual', codec: 'H.265/AAC', resolution: '1920x1080', bitrate: 1536 },
  { id: 'REC-004', callId: 'CALL-20260323-010', from: '1002', to: '2001', startTime: '2026-03-23 10:00:00', duration: 1800, fileSize: 230, filePath: '/data/rec/CALL-20260323-010.mp4', status: 'failed', streamType: 'video', codec: 'H.264/G.711', resolution: '1280x720', bitrate: 768 },
];

// ── System Metrics ──
export const initialSystemMetrics: SystemMetrics = {
  cpu: 23,
  memory: 67,
  memoryUsed: 6835,
  memoryTotal: 16384,
  diskUsed: 234,
  diskTotal: 2048,
  uptime: 1296000, // 15 days in seconds
  totalCalls: 1247,
  successRate: 98.4,
  activeConnections: 2,
};

// ── NAT Config ──
export const initialNatConfig: NatConfig = {
  enabled: true,
  publicIp: '47.100.88.22',
  stunServer: 'stun.sipnexus.local',
  stunPort: 3478,
  turnServer: 'turn.sipnexus.local',
  turnPort: 3478,
  rtpPortMin: 10000,
  rtpPortMax: 20000,
  keepAliveInterval: 30,
};

// ── Network Interfaces ──
export const initialNetworkInterfaces: NetworkInterface[] = [
  { name: 'eth0 (公网)', ip: '47.100.88.22', type: 'public', status: 'up', rxRate: 3240, txRate: 2180, rxBytes: 15728640000, txBytes: 8589934592 },
  { name: 'eth1 (内网)', ip: '192.168.1.1', type: 'private', status: 'up', rxRate: 5120, txRate: 4096, rxBytes: 52428800000, txBytes: 31457280000 },
];

// ── Bandwidth History ──
export const bandwidthHistory = Array.from({ length: 20 }, (_, i) => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - (20 - i));
  return {
    time: `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`,
    rx: Math.floor(1800 + Math.random() * 2500),
    tx: Math.floor(1200 + Math.random() * 1800),
  };
});

// ── Call Volume History ──
export const callVolumeHistory = Array.from({ length: 12 }, (_, i) => ({
  hour: `${String(i * 2).padStart(2,'0')}:00`,
  calls: Math.floor(20 + Math.random() * 120),
}));

// ── System Logs ──
export const initialLogs: LogEntry[] = [
  { id: 'log-001', timestamp: '09:00:00.001', level: 'INFO',  module: 'System',      message: 'SIP NEXUS 服务启动，版本 v2.4.0' },
  { id: 'log-002', timestamp: '09:00:00.120', level: 'INFO',  module: 'SipServer',   message: '监听 UDP:5060 TCP:5060 TLS:5061 成功' },
  { id: 'log-003', timestamp: '09:00:00.250', level: 'INFO',  module: 'H323Server',  message: '监听 TCP:1720 (H.323 GK) 成功' },
  { id: 'log-004', timestamp: '09:00:01.000', level: 'INFO',  module: 'MediaRelay',  message: 'RTP 端口池初始化: 10000-20000 (10001 个端口)' },
  { id: 'log-005', timestamp: '09:00:01.500', level: 'INFO',  module: 'MP4Recorder', message: '录制目录 /data/rec/ 就绪，可用空间: 1814 GB' },
  { id: 'log-006', timestamp: '09:00:05.000', level: 'SIP',   module: 'SipServer',   message: '[REGISTER] 2001@192.168.1.200 注册成功 (录播服务器)' },
  { id: 'log-007', timestamp: '09:00:05.100', level: 'SIP',   module: 'SipServer',   message: '[REGISTER] 3001@192.168.1.10 注册成功 (H.323网关)' },
  { id: 'log-008', timestamp: '09:00:10.000', level: 'SIP',   module: 'SipServer',   message: '[REGISTER] 1001@192.168.1.101 注册成功' },
  { id: 'log-009', timestamp: '09:00:10.050', level: 'SIP',   module: 'SipServer',   message: '[REGISTER] 1002@192.168.1.102 注册成功' },
  { id: 'log-010', timestamp: '09:00:10.100', level: 'SIP',   module: 'SipServer',   message: '[REGISTER] 1003@10.0.0.103 注册成功 (NAT穿透)' },
  { id: 'log-011', timestamp: '09:00:30.000', level: 'SIP',   module: 'SipServer',   message: '[INVITE] 1002 → 2001 (录播被叫)' },
  { id: 'log-012', timestamp: '09:00:30.050', level: 'SIP',   module: 'SipServer',   message: '[SDP] 协商结果: H.264 1920x1080 2048kbps + G.722 128kbps (双流)' },
  { id: 'log-013', timestamp: '09:00:30.100', level: 'RTP',   module: 'MediaRelay',  message: '分配 RTP 端口对: 10024/10025 (视频), 10026/10027 (音频)' },
  { id: 'log-014', timestamp: '09:00:30.200', level: 'REC',   module: 'MP4Recorder', message: '开始录制 CALL-20260324-001 → /data/rec/CALL-20260324-001.mp4' },
  { id: 'log-015', timestamp: '09:00:30.210', level: 'RTP',   module: 'MediaRelay',  message: '媒体流建立: 192.168.1.102:10024 ↔ 192.168.1.200:20010' },
  { id: 'log-016', timestamp: '09:05:00.000', level: 'DEBUG', module: 'MediaRelay',  message: 'RTP 统计: 丢包率 0.1%, 抖动 2ms, 码率 2048kbps' },
  { id: 'log-017', timestamp: '09:06:24.000', level: 'SIP',   module: 'SipServer',   message: '[INVITE] 1001 → 1003 (点对点通话)' },
  { id: 'log-018', timestamp: '09:06:24.100', level: 'SIP',   module: 'SipServer',   message: '[SDP] 协商结果: G.711 64kbps (仅音频)' },
  { id: 'log-019', timestamp: '09:10:00.000', level: 'INFO',  module: 'System',      message: '系统心跳正常，活跃连接: 2，CPU: 23%，内存: 67%' },
  { id: 'log-020', timestamp: '09:12:00.000', level: 'WARN',  module: 'MediaRelay',  message: '磁盘使用率 11.4%，剩余 1814 GB，建议关注' },
];

// ── Call Chain Sessions ──
export const initialCallChains: CallChainSession[] = [
  {
    id: 'ch1',
    callerName: '会议室 B',
    callerExtension: '1002',
    callerIp: '192.168.1.102:5060',
    overallStatus: 'active',
    recording: true,
    streamType: 'dual',
    recordFile: '/data/rec/CALL-20260324-001.mp4',
    steps: [
      { id: 's1', step: 1, label: 'SIP INVITE', detail: '1002@192.168.1.102 → 2001@192.168.1.200 (录播被叫)', status: 'success', timestamp: '09:00:30.001', duration: 12 },
      { id: 's2', step: 2, label: '身份验证', detail: 'Digest Auth 验证通过，用户 1002 授权录制', status: 'success', timestamp: '09:00:30.013', duration: 8 },
      { id: 's3', step: 3, label: 'SDP 协商', detail: 'H.264 1920x1080@30fps 2048kbps + G.722 128kbps 双流 H.239', status: 'success', timestamp: '09:00:30.021', duration: 15 },
      { id: 's4', step: 4, label: 'NAT 穿透', detail: 'STUN 检测内网地址 192.168.1.102，直连模式', status: 'success', timestamp: '09:00:30.036', duration: 5 },
      { id: 's5', step: 5, label: 'RTP 媒体建立', detail: '视频流 10024/10025 · 音频流 10026/10027 · 双向媒体确认', status: 'success', timestamp: '09:00:30.041', duration: 45 },
      { id: 's6', step: 6, label: '录制启动', detail: 'MP4 封装器初始化 → /data/rec/CALL-20260324-001.mp4', status: 'success', timestamp: '09:00:30.086', duration: 18 },
      { id: 's7', step: 7, label: '码流接收', detail: '实时写入 H.264+AAC · 当前帧 #4821 · 2048kbps · 0.1%丢包', status: 'processing', timestamp: '09:00:30.104' },
    ],
  },
  {
    id: 'ch2',
    callerName: '会议室 A',
    callerExtension: '1001',
    callerIp: '192.168.1.101:5060',
    overallStatus: 'active',
    recording: false,
    streamType: 'audio',
    steps: [
      { id: 's1', step: 1, label: 'SIP INVITE', detail: '1001@192.168.1.101 → 1003@10.0.0.103 (点对点)', status: 'success', timestamp: '09:06:24.001', duration: 10 },
      { id: 's2', step: 2, label: '身份验证', detail: 'Digest Auth 验证通过', status: 'success', timestamp: '09:06:24.011', duration: 6 },
      { id: 's3', step: 3, label: 'SDP 协商', detail: 'G.711 PCMU 64kbps 仅音频', status: 'success', timestamp: '09:06:24.017', duration: 12 },
      { id: 's4', step: 4, label: 'NAT 穿透', detail: 'STUN 检测 10.0.0.103 为 NAT 后地址，中继模式', status: 'success', timestamp: '09:06:24.029', duration: 28 },
      { id: 's5', step: 5, label: 'RTP 媒体建立', detail: '音频流 10030/10031 · 双向媒体确认', status: 'success', timestamp: '09:06:24.057', duration: 30 },
      { id: 's6', step: 6, label: '通话进行中', detail: 'G.711 音频 · 64kbps · 抖动 1ms · 丢包 0.0%', status: 'processing', timestamp: '09:06:24.087' },
    ],
  },
];

// ── Utility functions ──
export function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (d > 0) return `${d}d ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1e12) return `${(bytes / 1e12).toFixed(1)} TB`;
  if (bytes >= 1e9)  return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6)  return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${(bytes / 1e3).toFixed(1)} KB`;
}
