/**
 * kamailio.ts
 * 通过 HTTP API 查询 Kamailio 注册状态 + 真实系统指标 + 系统日志
 * API 部署于生产服务器 nginx 反向代理: https://115.190.186.60/sip-api/
 */

const KAMAILIO_API_BASE = process.env.KAMAILIO_API_URL || "https://115.190.186.60/sip-api";
const KAMAILIO_API_TOKEN = process.env.KAMAILIO_API_TOKEN || "SipNexusApi2024!";

export interface KamailioRegistration {
  username: string;
  domain: string;
  contact: string;
  received: string | null;
  expires: string;
  last_modified: string;
  user_agent: string | null;
  socket: string | null;
  callid: string;
}

export interface KamailioSystemMetrics {
  cpu: number;
  memory: number;
  memoryTotal: number;
  memoryUsed: number;
  disk: number;
  diskTotal: number;
  uptime: number;
  networkRxBytes: number;
  networkTxBytes: number;
  kamailioActive: boolean;
  loadAvg: number[];
  timestamp: string;
  error?: string;
}

interface KamailioApiResponse {
  registrations: KamailioRegistration[];
  subscribers: { username: string; domain: string }[];
  timestamp: string;
}

// 通用 fetch 函数（处理自签名证书）
async function fetchKamailioApi<T = KamailioApiResponse>(path: string): Promise<T> {
  const url = `${KAMAILIO_API_BASE}${path}`;
  const prevRejectUnauthorized = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  if (url.startsWith("https")) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  }
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${KAMAILIO_API_TOKEN}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Kamailio API error: ${res.status} ${res.statusText}`);
    return res.json() as Promise<T>;
  } finally {
    if (url.startsWith("https")) {
      if (prevRejectUnauthorized === undefined) {
        delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
      } else {
        process.env.NODE_TLS_REJECT_UNAUTHORIZED = prevRejectUnauthorized;
      }
    }
  }
}

/**
 * 获取当前所有在线注册（未过期）
 */
export async function getKamailioRegistrations(): Promise<KamailioRegistration[]> {
  try {
    const data = await fetchKamailioApi<KamailioRegistration[] | KamailioApiResponse>("/registrations");
    // API returns array directly
    if (Array.isArray(data)) return data;
    return (data as KamailioApiResponse).registrations ?? [];
  } catch (err) {
    console.error("[Kamailio] Failed to fetch registrations:", err);
    return [];
  }
}

/**
 * 获取所有已知 SIP 账号（subscriber 表），去重只取唯一分机号
 */
export async function getKamailioSubscribers(): Promise<{ username: string; domain: string }[]> {
  try {
    const rawData = await fetchKamailioApi<KamailioRegistration[] | KamailioApiResponse>("/subscribers");
    const data = Array.isArray(rawData) ? rawData : (rawData as KamailioApiResponse).subscribers ?? [];
    const seen = new Set<string>();
    const result: { username: string; domain: string }[] = [];
    for (const sub of data) {
      if (!seen.has(sub.username)) {
        seen.add(sub.username);
        result.push(sub);
      }
    }
    return result;
  } catch (err) {
    console.error("[Kamailio] Failed to fetch subscribers:", err);
    return [];
  }
}

/**
 * 获取真实服务器系统指标（CPU、内存、磁盘、网络、运行时间）
 */
export async function getKamailioSystemMetrics(): Promise<KamailioSystemMetrics | null> {
  try {
    const data = await fetchKamailioApi<KamailioSystemMetrics>("/metrics");
    return data;
  } catch (err) {
    console.error("[Kamailio] Failed to fetch system metrics:", err);
    return null;
  }
}

/**
 * 获取 Kamailio 系统日志（最近 50 条）
 */
export async function getKamailioLogs(): Promise<string[]> {
  try {
    const data = await fetchKamailioApi<{ logs: string[]; timestamp: string }>("/logs");
    return data.logs ?? [];
  } catch (err) {
    console.error("[Kamailio] Failed to fetch logs:", err);
    return [];
  }
}

export interface CallRecord {
  id: number;
  callid: string;
  method: string;
  sip_code: string;
  sip_reason: string;
  time: string;
  src_user: string;
  src_domain: string;
  src_ip: string;
  dst_user: string;
  dst_domain: string;
  start_time?: string | null;
  end_time?: string | null;
  duration?: number | null;
}

export interface MissedCall {
  id: number;
  callid: string;
  sip_code: string;
  sip_reason: string;
  time: string;
  src_user: string;
  src_ip: string;
  dst_user: string;
}

/**
 * 获取通话记录（来自 Kamailio acc 表）
 */
export async function getCallRecords(limit = 100, offset = 0): Promise<{ records: CallRecord[]; total: number }> {
  try {
    const data = await fetchKamailioApi<{ records: CallRecord[]; total: number }>(
      `/calls?limit=${limit}&offset=${offset}`
    );
    return data;
  } catch (err) {
    console.error("[Kamailio] Failed to fetch call records:", err);
    return { records: [], total: 0 };
  }
}

/**
 * 获取未接来电（来自 Kamailio missed_calls 表）
 */
export async function getMissedCalls(): Promise<MissedCall[]> {
  try {
    const data = await fetchKamailioApi<MissedCall[]>("/missed-calls");
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("[Kamailio] Failed to fetch missed calls:", err);
    return [];
  }
}

/**
 * 重置 SIP 账号密码（更新 Kamailio subscriber 表的 ha1/ha1b）
 */
export async function resetSipPassword(username: string, password: string): Promise<{ success: boolean; affectedRows: number }> {
  const url = `${KAMAILIO_API_BASE}/reset-password`;
  const prevRejectUnauthorized = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${KAMAILIO_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Reset password API error: ${res.status}`);
    return res.json() as Promise<{ success: boolean; affectedRows: number }>;
  } finally {
    if (prevRejectUnauthorized === undefined) {
      delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    } else {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = prevRejectUnauthorized;
    }
  }
}

// ─── H.323 Gateway Functions ──────────────────────────────────────────────

export interface H323Status {
  running: boolean;
  version?: string;
  port?: number;
  rasPort?: number;
  gatekeeper?: string;
  codecs?: string;
  activeCalls?: number;
  externIp?: string;
  error?: string;
}

export interface H323Endpoint {
  name: string;
  host: string;
  port: string;
  status: string;
}

export interface RtpAudioQos {
  rxKbps: number;
  txKbps: number;
  lossPct: number;
  jitterMs: number;
  rttMs: number;
  source: string; // 'pjsip' | 'rtcp-estimate'
}

export interface H239DualStream {
  active: boolean;
  videoSupported: boolean;
  mainStreamKbps: number;    // 主流（摄像头）码率
  contentStreamKbps: number; // 辅流（内容共享）码率
  lossPct: number;
  jitterMs: number;
}

export interface H323ActiveCall {
  channel: string;
  context: string;
  exten: string;
  state: string;
  duration: string;
  rtpAudio?: RtpAudioQos;
  h239?: H239DualStream;
}

export interface QosSnapshot {
  audioRxKbps: number;
  audioTxKbps: number;
  audioLossPct: number;
  audioJitterMs: number;
  rttMs: number;
  videoRxKbps: number;
  videoTxKbps: number;
  videoLossPct: number;
  h239Active: boolean;
  peakAudioKbps: number;
  totalPackets: number;
  lostPackets: number;
  codecAudio: string;
  codecVideo: string | null;
}

export interface SignalPhase {
  phase: string;
  status: 'done' | 'error' | 'pending';
  timestamp: string;
  detail: string;
}

export interface H323CallRecord {
  clid: string;
  src: string;
  dst: string;
  context: string;
  channel: string;
  dstchannel: string;
  start: string;
  answer: string;
  end: string;
  duration: number;
  billsec: number;
  disposition: string;
  h323Caller: string;
  h323CallerIp: string;
  protocol: string;
  qosSnapshot?: QosSnapshot | null;
  signalPhases?: SignalPhase[];
}

export interface H323LogEntry {
  timestamp: string;
  message: string;
  level: string;
}

async function fetchKamailio<T>(path: string): Promise<T> {
  const url = `${KAMAILIO_API_BASE}${path}`;
  const prev = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${KAMAILIO_API_TOKEN}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json() as Promise<T>;
  } finally {
    if (prev === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    else process.env.NODE_TLS_REJECT_UNAUTHORIZED = prev;
  }
}

export async function getH323Status(): Promise<H323Status> {
  try {
    return await fetchKamailio<H323Status>("/h323/status");
  } catch (err) {
    console.error("[H323] Failed to fetch status:", err);
    return { running: false, error: String(err) };
  }
}

export async function getH323Endpoints(): Promise<H323Endpoint[]> {
  try {
    const data = await fetchKamailio<H323Endpoint[]>("/h323/endpoints");
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("[H323] Failed to fetch endpoints:", err);
    return [];
  }
}

export async function getH323ActiveCalls(): Promise<H323ActiveCall[]> {
  try {
    const data = await fetchKamailio<H323ActiveCall[]>("/h323/calls");
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("[H323] Failed to fetch active calls:", err);
    return [];
  }
}

export async function getH323CallRecords(): Promise<H323CallRecord[]> {
  try {
    const data = await fetchKamailio<H323CallRecord[]>("/h323/cdr");
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("[H323] Failed to fetch CDR:", err);
    return [];
  }
}

export async function getH323Logs(): Promise<H323LogEntry[]> {
  try {
    const data = await fetchKamailio<H323LogEntry[]>("/h323/logs");
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("[H323] Failed to fetch logs:", err);
    return [];
  }
}

// ─── Recorder Concurrent Status Functions ─────────────────────────────────

export interface RecorderRegistration {
  contact: string;
  received: string;
  expires: string;
  ttl: number;
  userAgent: string;
  socket: string;
  lastModified: string;
}

export interface RecorderDevice {
  number: string;
  type: string;
  label: string;
  username: string;
  registrations: RecorderRegistration[];
  count: number;
  online: boolean;
}

export interface RecorderStatusResult {
  success: boolean;
  timestamp: string;
  recorders: RecorderDevice[];
  regularAccounts: Array<{ username: string; registrations: RecorderRegistration[]; count: number }>;
  totalOnline: number;
  recorderOnline: number;
  totalConcurrent: number;
}

export async function getRecorderStatus(): Promise<RecorderStatusResult> {
  try {
    return await fetchKamailio<RecorderStatusResult>("/recorder/status");
  } catch (err) {
    console.error("[Recorder] Failed to fetch status:", err);
    return {
      success: false,
      timestamp: new Date().toISOString(),
      recorders: [],
      regularAccounts: [],
      totalOnline: 0,
      recorderOnline: 0,
      totalConcurrent: 0,
    };
  }
}

export interface RecorderCallRecord {
  id: number;
  method: string;
  callid: string;
  src_user: string;
  src_domain: string;
  src_ip: string;
  dst_user: string;
  dst_domain: string;
  dst_ip: string;
  time: string;
  sip_code: string;
  sip_reason: string;
  duration: number;
}

export async function getRecorderCalls(): Promise<{ success: boolean; calls: RecorderCallRecord[] }> {
  try {
    return await fetchKamailio<{ success: boolean; calls: RecorderCallRecord[] }>("/recorder/calls");
  } catch (err) {
    console.error("[Recorder] Failed to fetch calls:", err);
    return { success: false, calls: [] };
  }
}

// ─── Diagnostic Test Number Functions ────────────────────────────────────────

export interface DiagnosticCall {
  id: number;
  test_number: string;
  caller_number: string;
  caller_ip: string;
  caller_ua: string;
  call_start: string;
  call_answer: string | null;
  call_end: string | null;
  duration_sec: number;
  sip_code: string;
  codec_audio: string;
  codec_video: string;
  rtp_rx_packets: number;
  rtp_tx_packets: number;
  rtp_lost_packets: number;
  test_result: "success" | "failed" | "timeout" | "no_audio" | "no_video";
  diagnosis: string | null;
  callid: string;
  created_at: string;
}

export interface DiagnosticStats {
  total_tests: number;
  success_count: number;
  failed_count: number;
  avg_duration: number;
  unique_callers: number;
  unique_ips: number;
  last_test_time: string | null;
}

export interface DiagnosticByNumber {
  test_number: string;
  count: number;
  success: number;
  avg_duration: number;
}

export interface DiagnosticSummary {
  success: boolean;
  stats: DiagnosticStats;
  byNumber: DiagnosticByNumber[];
  recentIssues: DiagnosticCall[];
  codecStats: Array<{ codec_audio: string; count: number }>;
  recentCalls: DiagnosticCall[];
}

export async function getDiagnosticSummary(): Promise<DiagnosticSummary> {
  try {
    return await fetchKamailio<DiagnosticSummary>("/diagnostic/summary");
  } catch (err) {
    console.error("[Diagnostic] Failed to fetch summary:", err);
    return {
      success: false,
      stats: { total_tests: 0, success_count: 0, failed_count: 0, avg_duration: 0, unique_callers: 0, unique_ips: 0, last_test_time: null },
      byNumber: [],
      recentIssues: [],
      codecStats: [],
      recentCalls: [],
    };
  }
}

export async function getDiagnosticCalls(params?: { limit?: number; offset?: number; test_number?: string; caller?: string }): Promise<{ success: boolean; data: DiagnosticCall[]; total: number }> {
  try {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    if (params?.test_number) qs.set("test_number", params.test_number);
    if (params?.caller) qs.set("caller", params.caller);
    const path = `/diagnostic/calls${qs.toString() ? "?" + qs.toString() : ""}`;
    return await fetchKamailio<{ success: boolean; data: DiagnosticCall[]; total: number }>(path);
  } catch (err) {
    console.error("[Diagnostic] Failed to fetch calls:", err);
    return { success: false, data: [], total: 0 };
  }
}
