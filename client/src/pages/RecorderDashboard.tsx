import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, Radio, Wifi, WifiOff, Clock, Server, Activity, Phone, PhoneOff } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface RecorderRegistration {
  contact: string;
  received: string;
  expires: string;
  ttl: number;
  userAgent: string;
  socket: string;
  lastModified: string;
}

interface RecorderDevice {
  number: string;
  type: string;
  label: string;
  username: string;
  registrations: RecorderRegistration[];
  count: number;
  online: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function extractIp(contact: string): string {
  const match = contact.match(/@([\d.]+)/);
  return match ? match[1] : contact;
}

function extractPort(contact: string): string {
  const match = contact.match(/:(\d+)(?:;|$)/);
  return match ? match[1] : "5060";
}

function formatUptime(lastModified: string, expires: string): string {
  const now = Date.now();
  const mod = new Date(lastModified).getTime();
  const exp = new Date(expires).getTime();
  const regDuration = exp - mod; // registration window
  const elapsed = now - mod;
  const seconds = Math.floor(elapsed / 1000);
  if (seconds < 60) return `${seconds}秒`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`;
  return `${Math.floor(seconds / 3600)}小时${Math.floor((seconds % 3600) / 60)}分`;
}

function formatTTL(ttl: number): string {
  if (ttl <= 0) return "已过期";
  if (ttl < 60) return `${ttl}秒`;
  return `${Math.floor(ttl / 60)}分${ttl % 60}秒`;
}

// ─── Neon color palette for each recorder number ─────────────────────────────
const RECORDER_COLORS = [
  { border: "oklch(0.72 0.25 195)", glow: "oklch(0.72 0.25 195 / 0.3)", bg: "oklch(0.72 0.25 195 / 0.05)", text: "oklch(0.85 0.18 195)" },
  { border: "oklch(0.72 0.25 280)", glow: "oklch(0.72 0.25 280 / 0.3)", bg: "oklch(0.72 0.25 280 / 0.05)", text: "oklch(0.85 0.18 280)" },
  { border: "oklch(0.72 0.25 145)", glow: "oklch(0.72 0.25 145 / 0.3)", bg: "oklch(0.72 0.25 145 / 0.05)", text: "oklch(0.85 0.18 145)" },
  { border: "oklch(0.72 0.25 55)",  glow: "oklch(0.72 0.25 55 / 0.3)",  bg: "oklch(0.72 0.25 55 / 0.05)",  text: "oklch(0.85 0.18 55)" },
  { border: "oklch(0.72 0.25 330)", glow: "oklch(0.72 0.25 330 / 0.3)", bg: "oklch(0.72 0.25 330 / 0.05)", text: "oklch(0.85 0.18 330)" },
];

// ─── Sub-components ───────────────────────────────────────────────────────────
function PulsingDot({ online }: { online: boolean }) {
  return (
    <span className="relative flex h-2.5 w-2.5">
      {online && (
        <span
          className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
          style={{ background: "oklch(0.72 0.25 145)" }}
        />
      )}
      <span
        className="relative inline-flex rounded-full h-2.5 w-2.5"
        style={{ background: online ? "oklch(0.72 0.25 145)" : "oklch(0.45 0.05 0)" }}
      />
    </span>
  );
}

function RegistrationRow({ reg, index }: { reg: RecorderRegistration; index: number }) {
  const ip = extractIp(reg.contact);
  const port = extractPort(reg.contact);
  const receivedIp = extractIp(reg.received);
  const uptime = formatUptime(reg.lastModified, reg.expires);
  const ttl = formatTTL(reg.ttl);
  const isExpired = reg.ttl <= 0;

  return (
    <div
      className="grid grid-cols-12 gap-2 px-3 py-2 text-[11px] font-mono transition-all"
      style={{
        background: index % 2 === 0 ? "oklch(0.12 0.02 220 / 0.5)" : "transparent",
        borderBottom: "1px solid oklch(0.65 0.22 220 / 0.06)",
        opacity: isExpired ? 0.5 : 1,
      }}
    >
      <div className="col-span-1 flex items-center">
        <PulsingDot online={!isExpired} />
      </div>
      <div className="col-span-3 flex items-center gap-1" style={{ color: "oklch(0.75 0.15 195)" }}>
        <span>{ip}</span>
        <span style={{ color: "oklch(0.45 0.05 220)" }}>:{port}</span>
      </div>
      <div className="col-span-2 flex items-center" style={{ color: "oklch(0.65 0.10 220)" }}>
        {receivedIp}
      </div>
      <div className="col-span-3 flex items-center truncate" style={{ color: "oklch(0.55 0.05 220)" }}>
        {reg.userAgent?.split("/")[0] ?? "Unknown"}
      </div>
      <div className="col-span-2 flex items-center" style={{ color: "oklch(0.65 0.15 145)" }}>
        <Clock className="w-3 h-3 mr-1 flex-shrink-0" />
        {uptime}
      </div>
      <div className="col-span-1 flex items-center justify-end">
        <span
          className="px-1.5 py-0.5 rounded-sm text-[9px]"
          style={{
            background: isExpired ? "oklch(0.45 0.15 0 / 0.2)" : "oklch(0.72 0.25 145 / 0.1)",
            color: isExpired ? "oklch(0.65 0.15 0)" : "oklch(0.72 0.25 145)",
            border: `1px solid ${isExpired ? "oklch(0.45 0.15 0 / 0.3)" : "oklch(0.72 0.25 145 / 0.3)"}`,
          }}
        >
          {ttl}
        </span>
      </div>
    </div>
  );
}

function RecorderCard({ device, colorIdx }: { device: RecorderDevice; colorIdx: number }) {
  const color = RECORDER_COLORS[colorIdx % RECORDER_COLORS.length];
  const [expanded, setExpanded] = useState(true);

  return (
    <div
      className="rounded-sm overflow-hidden transition-all duration-300"
      style={{
        border: `1px solid ${device.online ? color.border : "oklch(0.30 0.05 220)"}`,
        boxShadow: device.online ? `0 0 12px ${color.glow}, inset 0 0 20px ${color.bg}` : "none",
        background: "oklch(0.09 0.02 220)",
      }}
    >
      {/* Card Header */}
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
        style={{
          background: device.online ? color.bg : "oklch(0.10 0.02 220 / 0.5)",
          borderBottom: `1px solid ${device.online ? color.border : "oklch(0.25 0.05 220)"} `,
        }}
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center gap-3">
          <PulsingDot online={device.online} />
          <span
            className="font-mono text-base font-bold tracking-widest"
            style={{ color: device.online ? color.text : "oklch(0.45 0.05 220)" }}
          >
            {device.number}
          </span>
          <span className="font-mono text-[10px]" style={{ color: "oklch(0.50 0.05 220)" }}>
            外部录播设备
          </span>
          {device.online && (
            <span
              className="px-2 py-0.5 rounded-sm text-[9px] font-mono font-bold tracking-wider"
              style={{
                background: color.bg,
                color: color.text,
                border: `1px solid ${color.border}`,
              }}
            >
              ONLINE
            </span>
          )}
          {!device.online && (
            <span
              className="px-2 py-0.5 rounded-sm text-[9px] font-mono font-bold tracking-wider"
              style={{
                background: "oklch(0.45 0.15 0 / 0.1)",
                color: "oklch(0.65 0.15 0)",
                border: "1px solid oklch(0.45 0.15 0 / 0.3)",
              }}
            >
              OFFLINE
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5" style={{ color: device.online ? color.text : "oklch(0.35 0.05 220)" }} />
            <span className="font-mono text-sm font-bold" style={{ color: device.online ? color.text : "oklch(0.35 0.05 220)" }}>
              {device.count}
            </span>
            <span className="font-mono text-[10px]" style={{ color: "oklch(0.45 0.05 220)" }}>
              路并发
            </span>
          </div>
          <span className="font-mono text-[10px]" style={{ color: "oklch(0.40 0.05 220)" }}>
            {expanded ? "▲" : "▼"}
          </span>
        </div>
      </div>

      {/* Registration Table */}
      {expanded && (
        <div>
          {device.registrations.length === 0 ? (
            <div className="flex items-center justify-center py-6 gap-2" style={{ color: "oklch(0.40 0.05 220)" }}>
              <WifiOff className="w-4 h-4" />
              <span className="font-mono text-xs">无活跃注册</span>
            </div>
          ) : (
            <>
              {/* Table Header */}
              <div
                className="grid grid-cols-12 gap-2 px-3 py-1.5 text-[10px] font-mono font-bold tracking-wider"
                style={{
                  color: "oklch(0.45 0.05 220)",
                  borderBottom: "1px solid oklch(0.65 0.22 220 / 0.1)",
                  background: "oklch(0.08 0.02 220 / 0.5)",
                }}
              >
                <div className="col-span-1">状态</div>
                <div className="col-span-3">联系地址</div>
                <div className="col-span-2">接收 IP</div>
                <div className="col-span-3">User-Agent</div>
                <div className="col-span-2">在线时长</div>
                <div className="col-span-1 text-right">TTL</div>
              </div>
              {device.registrations.map((reg, i) => (
                <RegistrationRow key={`${reg.contact}-${i}`} reg={reg} index={i} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function RecorderDashboard() {
  const { data, isLoading, error, refetch } = trpc.recorder.status.useQuery(undefined, {
    refetchInterval: 15000, // Auto-refresh every 15 seconds
  });
  const { data: callsData } = trpc.recorder.calls.useQuery(undefined, {
    refetchInterval: 30000,
  });

  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [autoRefreshCountdown, setAutoRefreshCountdown] = useState(15);

  // Countdown timer
  useEffect(() => {
    const interval = setInterval(() => {
      setAutoRefreshCountdown(prev => {
        if (prev <= 1) {
          setLastRefresh(new Date());
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    refetch();
    setLastRefresh(new Date());
    setAutoRefreshCountdown(15);
  };

  const recorders: RecorderDevice[] = data?.recorders ?? [];
  const totalConcurrent = data?.totalConcurrent ?? 0;
  const recorderOnline = data?.recorderOnline ?? 0;
  const totalOnline = data?.totalOnline ?? 0;
  const calls = callsData?.calls ?? [];

  // Stats
  const totalRegistrations = recorders.reduce((sum, r) => sum + r.count, 0);
  const maxConcurrentPerDevice = Math.max(...recorders.map(r => r.count), 0);

  return (
    <div className="min-h-screen p-6 space-y-6" style={{ background: "transparent" }}>
      {/* ── Page Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div
              className="w-1 h-6 rounded-full"
              style={{ background: "oklch(0.72 0.25 195)", boxShadow: "0 0 8px oklch(0.72 0.25 195)" }}
            />
            <h1
              className="font-mono text-xl font-bold tracking-widest"
              style={{ color: "oklch(0.88 0.15 195)", textShadow: "0 0 20px oklch(0.72 0.25 195 / 0.5)" }}
            >
              录播并发状态驾驶舱
            </h1>
            <span
              className="px-2 py-0.5 rounded-sm text-[9px] font-mono font-bold tracking-widest animate-pulse"
              style={{
                background: "oklch(0.72 0.25 145 / 0.1)",
                color: "oklch(0.72 0.25 145)",
                border: "1px solid oklch(0.72 0.25 145 / 0.4)",
              }}
            >
              LIVE
            </span>
          </div>
          <p className="font-mono text-xs" style={{ color: "oklch(0.50 0.05 220)" }}>
            RECORDER CONCURRENT STATUS · 5001-5005 · SIP-Recorder/3.0
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-[10px]" style={{ color: "oklch(0.45 0.05 220)" }}>
            <Clock className="w-3 h-3" />
            <span>上次刷新: {lastRefresh.toLocaleTimeString()}</span>
            <span style={{ color: "oklch(0.65 0.22 220 / 0.4)" }}>|</span>
            <span style={{ color: "oklch(0.65 0.15 145)" }}>{autoRefreshCountdown}s 后自动刷新</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading}
            className="font-mono text-[11px] h-7 px-3"
            style={{
              background: "oklch(0.12 0.03 220)",
              border: "1px solid oklch(0.65 0.22 220 / 0.3)",
              color: "oklch(0.75 0.15 220)",
            }}
          >
            <RefreshCw className={`w-3 h-3 mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
            刷新
          </Button>
        </div>
      </div>

      {/* ── Stats Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "并发注册总路数",
            value: totalConcurrent,
            unit: "路",
            icon: Radio,
            color: "195",
            desc: "当前活跃注册",
          },
          {
            label: "在线录播设备",
            value: recorderOnline,
            unit: `/ 5`,
            icon: Server,
            color: "145",
            desc: "5001-5005 在线数",
          },
          {
            label: "最大并发路数",
            value: maxConcurrentPerDevice,
            unit: "路/设备",
            icon: Activity,
            color: "280",
            desc: "单号码最高并发",
          },
          {
            label: "全局在线账号",
            value: totalOnline,
            unit: "个",
            icon: Wifi,
            color: "55",
            desc: "所有 SIP 账号",
          },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="rounded-sm p-4 relative overflow-hidden"
              style={{
                background: `oklch(0.09 0.02 220)`,
                border: `1px solid oklch(0.65 0.22 ${stat.color} / 0.25)`,
                boxShadow: `0 0 20px oklch(0.65 0.22 ${stat.color} / 0.08)`,
              }}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="font-mono text-[10px] tracking-wider" style={{ color: "oklch(0.50 0.05 220)" }}>
                  {stat.label}
                </span>
                <Icon className="w-4 h-4" style={{ color: `oklch(0.65 0.22 ${stat.color})` }} />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span
                  className="font-mono text-3xl font-bold"
                  style={{
                    color: `oklch(0.85 0.20 ${stat.color})`,
                    textShadow: `0 0 20px oklch(0.65 0.22 ${stat.color} / 0.5)`,
                  }}
                >
                  {isLoading ? "..." : stat.value}
                </span>
                <span className="font-mono text-xs" style={{ color: `oklch(0.65 0.15 ${stat.color})` }}>
                  {stat.unit}
                </span>
              </div>
              <p className="font-mono text-[10px] mt-1" style={{ color: "oklch(0.40 0.05 220)" }}>
                {stat.desc}
              </p>
              {/* Decorative corner */}
              <div
                className="absolute top-0 right-0 w-8 h-8 opacity-10"
                style={{
                  background: `radial-gradient(circle at top right, oklch(0.65 0.22 ${stat.color}), transparent)`,
                }}
              />
            </div>
          );
        })}
      </div>

      {/* ── Error State ── */}
      {error && (
        <div
          className="rounded-sm p-4 font-mono text-sm"
          style={{
            background: "oklch(0.45 0.15 0 / 0.1)",
            border: "1px solid oklch(0.45 0.15 0 / 0.3)",
            color: "oklch(0.75 0.15 0)",
          }}
        >
          ⚠ 无法连接到生产服务器 API：{error.message}
        </div>
      )}

      {/* ── Recorder Cards ── */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 mb-2">
          <div
            className="w-1 h-4 rounded-full"
            style={{ background: "oklch(0.65 0.22 220)", boxShadow: "0 0 6px oklch(0.65 0.22 220)" }}
          />
          <span className="font-mono text-xs font-bold tracking-wider" style={{ color: "oklch(0.65 0.22 220)" }}>
            录播设备并发注册详情
          </span>
          <span className="font-mono text-[10px]" style={{ color: "oklch(0.40 0.05 220)" }}>
            · 直连 Kamailio location 表 · 每 15 秒自动刷新
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div
                key={i}
                className="h-16 rounded-sm animate-pulse"
                style={{ background: "oklch(0.10 0.02 220)", border: "1px solid oklch(0.20 0.05 220)" }}
              />
            ))}
          </div>
        ) : recorders.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 rounded-sm gap-3"
            style={{
              background: "oklch(0.09 0.02 220)",
              border: "1px solid oklch(0.20 0.05 220)",
            }}
          >
            <WifiOff className="w-8 h-8" style={{ color: "oklch(0.35 0.05 220)" }} />
            <span className="font-mono text-sm" style={{ color: "oklch(0.45 0.05 220)" }}>
              暂无录播设备在线
            </span>
          </div>
        ) : (
          recorders.map((device, i) => (
            <RecorderCard key={device.number} device={device} colorIdx={i} />
          ))
        )}
      </div>

      {/* ── Regular Accounts with Multiple Registrations ── */}
      {data?.regularAccounts && data.regularAccounts.filter(a => a.count > 1).length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <div
              className="w-1 h-4 rounded-full"
              style={{ background: "oklch(0.65 0.22 55)", boxShadow: "0 0 6px oklch(0.65 0.22 55)" }}
            />
            <span className="font-mono text-xs font-bold tracking-wider" style={{ color: "oklch(0.65 0.22 55)" }}>
              多路并发注册账号
            </span>
            <span className="font-mono text-[10px]" style={{ color: "oklch(0.40 0.05 220)" }}>
              · 同一账号多设备同时注册
            </span>
          </div>
          {data.regularAccounts
            .filter(a => a.count > 1)
            .map((account, i) => (
              <div
                key={account.username}
                className="rounded-sm overflow-hidden"
                style={{
                  border: "1px solid oklch(0.65 0.22 55 / 0.3)",
                  background: "oklch(0.09 0.02 220)",
                }}
              >
                <div
                  className="flex items-center justify-between px-4 py-3"
                  style={{
                    background: "oklch(0.65 0.22 55 / 0.05)",
                    borderBottom: "1px solid oklch(0.65 0.22 55 / 0.15)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <PulsingDot online={true} />
                    <span className="font-mono text-base font-bold" style={{ color: "oklch(0.85 0.18 55)" }}>
                      {account.username}
                    </span>
                    <span className="font-mono text-[10px]" style={{ color: "oklch(0.50 0.05 220)" }}>
                      普通账号 · 多设备并发
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" style={{ color: "oklch(0.72 0.22 55)" }} />
                    <span className="font-mono text-sm font-bold" style={{ color: "oklch(0.85 0.18 55)" }}>
                      {account.count}
                    </span>
                    <span className="font-mono text-[10px]" style={{ color: "oklch(0.45 0.05 220)" }}>路并发</span>
                  </div>
                </div>
                <div
                  className="grid grid-cols-12 gap-2 px-3 py-1.5 text-[10px] font-mono font-bold tracking-wider"
                  style={{
                    color: "oklch(0.45 0.05 220)",
                    borderBottom: "1px solid oklch(0.65 0.22 220 / 0.1)",
                    background: "oklch(0.08 0.02 220 / 0.5)",
                  }}
                >
                  <div className="col-span-1">状态</div>
                  <div className="col-span-3">联系地址</div>
                  <div className="col-span-2">接收 IP</div>
                  <div className="col-span-3">User-Agent</div>
                  <div className="col-span-2">在线时长</div>
                  <div className="col-span-1 text-right">TTL</div>
                </div>
                {account.registrations.map((reg: RecorderRegistration, j: number) => (
                  <RegistrationRow key={`${reg.contact}-${j}`} reg={reg} index={j} />
                ))}
              </div>
            ))}
        </div>
      )}

      {/* ── Recent Call Records ── */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 mb-2">
          <div
            className="w-1 h-4 rounded-full"
            style={{ background: "oklch(0.65 0.22 280)", boxShadow: "0 0 6px oklch(0.65 0.22 280)" }}
          />
          <span className="font-mono text-xs font-bold tracking-wider" style={{ color: "oklch(0.65 0.22 280)" }}>
            最近通话记录
          </span>
          <span className="font-mono text-[10px]" style={{ color: "oklch(0.40 0.05 220)" }}>
            · 来自 Kamailio acc 表 · 最近 50 条
          </span>
        </div>

        <div
          className="rounded-sm overflow-hidden"
          style={{
            border: "1px solid oklch(0.65 0.22 280 / 0.2)",
            background: "oklch(0.09 0.02 220)",
          }}
        >
          {/* Table Header */}
          <div
            className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] font-mono font-bold tracking-wider"
            style={{
              color: "oklch(0.45 0.05 220)",
              borderBottom: "1px solid oklch(0.65 0.22 220 / 0.1)",
              background: "oklch(0.08 0.02 220)",
            }}
          >
            <div className="col-span-1">状态</div>
            <div className="col-span-2">主叫</div>
            <div className="col-span-2">被叫</div>
            <div className="col-span-2">源 IP</div>
            <div className="col-span-3">时间</div>
            <div className="col-span-1">时长</div>
            <div className="col-span-1 text-right">代码</div>
          </div>

          {calls.length === 0 ? (
            <div
              className="flex items-center justify-center py-8 gap-2"
              style={{ color: "oklch(0.40 0.05 220)" }}
            >
              <PhoneOff className="w-4 h-4" />
              <span className="font-mono text-xs">暂无通话记录</span>
            </div>
          ) : (
            calls.slice(0, 20).map((call: any, i: number) => {
              const isSuccess = call.sip_code === "200";
              const isMissed = call.sip_code === "487" || call.sip_code === "486";
              return (
                <div
                  key={call.id ?? i}
                  className="grid grid-cols-12 gap-2 px-3 py-2 text-[11px] font-mono transition-all"
                  style={{
                    background: i % 2 === 0 ? "oklch(0.12 0.02 220 / 0.5)" : "transparent",
                    borderBottom: "1px solid oklch(0.65 0.22 220 / 0.06)",
                  }}
                >
                  <div className="col-span-1 flex items-center">
                    {isSuccess ? (
                      <Phone className="w-3 h-3" style={{ color: "oklch(0.72 0.25 145)" }} />
                    ) : isMissed ? (
                      <PhoneOff className="w-3 h-3" style={{ color: "oklch(0.72 0.25 55)" }} />
                    ) : (
                      <Phone className="w-3 h-3" style={{ color: "oklch(0.45 0.05 220)" }} />
                    )}
                  </div>
                  <div className="col-span-2" style={{ color: "oklch(0.75 0.15 195)" }}>
                    {call.src_user ?? "-"}
                  </div>
                  <div className="col-span-2" style={{ color: "oklch(0.75 0.15 280)" }}>
                    {call.dst_user ?? "-"}
                  </div>
                  <div className="col-span-2" style={{ color: "oklch(0.55 0.05 220)" }}>
                    {call.src_ip ?? "-"}
                  </div>
                  <div className="col-span-3" style={{ color: "oklch(0.50 0.05 220)" }}>
                    {call.time ? new Date(call.time).toLocaleString("zh-CN") : "-"}
                  </div>
                  <div className="col-span-1" style={{ color: "oklch(0.65 0.10 220)" }}>
                    {call.duration ? `${call.duration}s` : "-"}
                  </div>
                  <div className="col-span-1 flex items-center justify-end">
                    <span
                      className="px-1.5 py-0.5 rounded-sm text-[9px]"
                      style={{
                        background: isSuccess
                          ? "oklch(0.72 0.25 145 / 0.1)"
                          : isMissed
                          ? "oklch(0.72 0.25 55 / 0.1)"
                          : "oklch(0.45 0.05 220 / 0.1)",
                        color: isSuccess
                          ? "oklch(0.72 0.25 145)"
                          : isMissed
                          ? "oklch(0.72 0.25 55)"
                          : "oklch(0.55 0.05 220)",
                        border: `1px solid ${
                          isSuccess
                            ? "oklch(0.72 0.25 145 / 0.3)"
                            : isMissed
                            ? "oklch(0.72 0.25 55 / 0.3)"
                            : "oklch(0.45 0.05 220 / 0.2)"
                        }`,
                      }}
                    >
                      {call.sip_code}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Footer ── */}
      <div
        className="flex items-center justify-between py-3 px-4 rounded-sm font-mono text-[10px]"
        style={{
          background: "oklch(0.08 0.02 220 / 0.5)",
          border: "1px solid oklch(0.65 0.22 220 / 0.1)",
          color: "oklch(0.40 0.05 220)",
        }}
      >
        <span>SIP NEXUS · 录播并发状态驾驶舱 · 数据源: 115.190.186.60 Kamailio location 表</span>
        <span>
          {data?.timestamp ? `数据时间: ${new Date(data.timestamp).toLocaleTimeString("zh-CN")}` : ""}
        </span>
      </div>
    </div>
  );
}
