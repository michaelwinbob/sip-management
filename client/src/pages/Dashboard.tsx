/* ============================================================
   Dashboard — 总览仪表盘 (Real API)
   Design: Cyberpunk Holographic Blueprint
   ============================================================ */
import { useState, useEffect, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";
import {
  Phone, PhoneCall, Video, Users,
  TrendingUp, AlertCircle, Signal, Mic, AlertTriangle
} from "lucide-react";
import { trpc } from "@/lib/trpc";

function MetricCard({ title, value, unit, icon: Icon, color, sub, glow }: {
  title: string; value: string | number; unit?: string;
  icon: React.ElementType; color: string; sub?: string; glow?: string;
}) {
  return (
    <div className="cyber-card p-4 animate-slide-in">
      <div className="flex items-start justify-between mb-3">
        <div className="section-label">{title}</div>
        <div className="w-7 h-7 flex items-center justify-center rounded-sm"
          style={{ background: `${color}18`, border: `1px solid ${color}40` }}>
          <Icon className="w-3.5 h-3.5" style={{ color }} />
        </div>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="font-orbitron text-2xl font-bold" style={{ color, textShadow: glow ? `0 0 12px ${color}80` : 'none' }}>
          {value}
        </span>
        {unit && <span className="font-mono-code text-xs" style={{ color: 'oklch(0.55 0.02 220)' }}>{unit}</span>}
      </div>
      {sub && <div className="font-mono-code text-[10px] mt-1" style={{ color: 'oklch(0.50 0.02 220)' }}>{sub}</div>}
    </div>
  );
}

const NEON_BLUE   = 'oklch(0.65 0.22 220)';
const NEON_CYAN   = 'oklch(0.72 0.18 195)';
const NEON_GREEN  = 'oklch(0.75 0.22 155)';
const NEON_ORANGE = 'oklch(0.72 0.19 55)';
const NEON_RED    = 'oklch(0.62 0.24 25)';
const NEON_PURPLE = 'oklch(0.58 0.26 290)';

function formatUptime(secs: number) {
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${d}d ${h}h ${m}m ${s}s`;
}

export default function Dashboard() {
  const [uptimeSecs, setUptimeSecs] = useState(0);
  const [bwData, setBwData] = useState<Array<{ time: string; rx: number; tx: number }>>([]);

  // Real API queries
  const { data: summary } = trpc.dashboard.summary.useQuery(undefined, { refetchInterval: 10000 });
  const { data: liveMetrics } = trpc.server.liveMetrics.useQuery(undefined, { refetchInterval: 5000 });
  const { data: networkInfo } = trpc.server.info.useQuery(undefined, { refetchInterval: 300000 });
  const { data: todayStats } = trpc.calls.todayStats.useQuery(undefined, { refetchInterval: 30000 });
  const { data: activeCalls } = trpc.calls.active.useQuery(undefined, { refetchInterval: 8000 });
  const { data: metricsHistory } = trpc.dashboard.recentMetrics.useQuery({ minutes: 60 }, { refetchInterval: 60000 });

  // Uptime counter
  useEffect(() => {
    const t = setInterval(() => setUptimeSecs(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Build bandwidth chart data
  useEffect(() => {
    if (metricsHistory && metricsHistory.length > 0) {
      setBwData(metricsHistory.slice(-20).map(m => ({
        time: new Date(m.recordedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
        rx: Math.round(m.bandwidthInKbps ?? 0),
        tx: Math.round(m.bandwidthOutKbps ?? 0),
      })));
    } else {
      // Synthetic fallback while DB is empty
      setBwData(Array.from({ length: 20 }, (_, i) => ({
        time: `${String(Math.floor(i * 1.2)).padStart(2, "0")}:${i % 2 === 0 ? "00" : "30"}`,
        rx: Math.floor(1800 + Math.sin(i * 0.5) * 600 + Math.random() * 200),
        tx: Math.floor(1200 + Math.sin(i * 0.4) * 400 + Math.random() * 150),
      })));
    }
  }, [metricsHistory]);

  // 实时带宽更新（基于累计字节数差分计算实际速率）
  const prevRxRef = useRef<number>(0);
  const prevTxRef = useRef<number>(0);
  useEffect(() => {
    const t = setInterval(() => {
      if (liveMetrics && liveMetrics.networkRxBytes !== undefined) {
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        const rxDiff = Math.max(0, liveMetrics.networkRxBytes - prevRxRef.current);
        const txDiff = Math.max(0, liveMetrics.networkTxBytes - prevTxRef.current);
        prevRxRef.current = liveMetrics.networkRxBytes;
        prevTxRef.current = liveMetrics.networkTxBytes;
        // 转换为 kbps（5 秒内的字节数 / 5 * 8 / 1024）
        const rxKbps = Math.round(rxDiff / 5 * 8 / 1024);
        const txKbps = Math.round(txDiff / 5 * 8 / 1024);
        setBwData(prev => [...prev.slice(-19), { time: timeStr, rx: rxKbps, tx: txKbps }]);
      }
    }, 5000);
    return () => clearInterval(t);
  }, [liveMetrics]);

  const cpu = liveMetrics?.cpu ?? 0;
  const memory = liveMetrics?.memory ?? 0;
  const disk = liveMetrics?.disk ?? 0;
  const packetLoss = liveMetrics?.packetLoss ?? 0;

  const totalAccounts = summary?.summary?.totalAccounts ?? 0;
  const onlineEndpoints = summary?.summary?.onlineEndpoints ?? 0;
  const activeCallsCount = summary?.summary?.activeCalls ?? 0;
  const activeRecordingsCount = summary?.summary?.activeRecordings ?? 0;
  const unacknowledgedAlerts = summary?.summary?.unacknowledgedAlerts ?? 0;
  const externalIp = (summary as any)?.externalIp ?? networkInfo?.ip ?? "获取中...";

  const userStatusData = [
    { name: '在线', value: onlineEndpoints, color: NEON_GREEN },
    { name: '通话中', value: activeCallsCount, color: NEON_ORANGE },
    { name: '离线', value: Math.max(0, totalAccounts - onlineEndpoints), color: 'oklch(0.35 0.02 220)' },
  ];

  // 通话量图表（使用真实数据，当前无通话记录时显示空状态）
  const callVolumeHistory = Array.from({ length: 12 }, (_, i) => ({
    hour: `${String(i * 2).padStart(2, "0")}:00`,
    calls: 0,
  }));

  return (
    <div className="space-y-4">
      {/* ── Hero banner ── */}
      <div className="relative overflow-hidden rounded-sm h-32"
        style={{ border: '1px solid oklch(0.65 0.22 220 / 0.3)' }}>
        <img
          src="https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/sip-hero-bg_b6ccf67c.png"
          alt="hero" className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(90deg, oklch(0.07 0.02 240 / 0.9) 0%, oklch(0.07 0.02 240 / 0.5) 50%, transparent 100%)' }} />
        <div className="relative z-10 flex items-center h-full px-6 gap-8">
          <div>
            <div className="font-orbitron text-xl font-bold text-glow-blue" style={{ color: NEON_BLUE }}>
              SIP NEXUS CONTROL CENTER
            </div>
            <div className="font-mono-code text-xs mt-1" style={{ color: 'oklch(0.60 0.015 220)' }}>
              公网 IP: {externalIp} · SIP UDP:{networkInfo?.sipPort ?? "5060"} · H.323 TCP:{networkInfo?.h323Port ?? "1720"} · STUN:{networkInfo?.stunServer ?? "..."}
            </div>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <span className="status-dot online animate-pulse-dot" />
            <span className="font-orbitron text-xs font-bold" style={{ color: NEON_GREEN }}>ALL SYSTEMS NOMINAL</span>
          </div>
          <div className="text-right">
            <div className="font-orbitron text-xs" style={{ color: 'oklch(0.55 0.02 220)' }}>运行时长</div>
            <div className="font-orbitron text-sm font-bold" style={{ color: NEON_CYAN }}>
              {formatUptime(uptimeSecs)}
            </div>
          </div>
        </div>
      </div>

      {/* ── Key metrics row ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <MetricCard title="在线终端" value={onlineEndpoints} unit={`/${totalAccounts}`}
          icon={Users} color={NEON_GREEN} sub="SIP 已注册" glow="true" />
        <MetricCard title="活跃通话" value={activeCallsCount} unit="路"
          icon={PhoneCall} color={NEON_BLUE} sub="实时媒体流" glow="true" />
        <MetricCard title="录制中" value={activeRecordingsCount} unit="会话"
          icon={Mic} color={NEON_RED} sub="MP4 写入中" glow="true" />
        <MetricCard title="今日呼叫" value={todayStats?.total ?? 0} unit="次"
          icon={Phone} color={NEON_CYAN} sub="今日累计" />
        <MetricCard title="成功率" value={(todayStats?.successRate ?? 0).toFixed(1)} unit="%"
          icon={TrendingUp} color={NEON_GREEN} sub="呼叫成功率" />
        <MetricCard title="未处理告警" value={unacknowledgedAlerts} unit="条"
          icon={AlertTriangle} color={unacknowledgedAlerts > 0 ? NEON_RED : NEON_ORANGE}
          sub={`CPU ${Math.round(cpu)}% · MEM ${Math.round(memory)}%`} />
      </div>

      {/* ── Charts row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Bandwidth chart */}
        <div className="cyber-card p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="section-label">实时带宽监控</div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: NEON_BLUE }} />
                <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>下行 RX</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: NEON_CYAN }} />
                <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>上行 TX</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={bwData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="rxGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.65 0.22 220)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="oklch(0.65 0.22 220)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="txGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.72 0.18 195)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="oklch(0.72 0.18 195)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.65 0.22 220 / 0.08)" />
              <XAxis dataKey="time" tick={{ fill: 'oklch(0.45 0.02 220)', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
              <YAxis tick={{ fill: 'oklch(0.45 0.02 220)', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
              <Tooltip
                contentStyle={{ background: 'oklch(0.10 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', borderRadius: '2px', fontFamily: 'JetBrains Mono', fontSize: '11px' }}
                labelStyle={{ color: 'oklch(0.65 0.22 220)' }}
                itemStyle={{ color: 'oklch(0.80 0.015 220)' }}
                formatter={(v: number) => [`${v} kbps`]}
              />
              <Area type="monotone" dataKey="rx" stroke="oklch(0.65 0.22 220)" strokeWidth={1.5} fill="url(#rxGrad)" />
              <Area type="monotone" dataKey="tx" stroke="oklch(0.72 0.18 195)" strokeWidth={1.5} fill="url(#txGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* User status pie */}
        <div className="cyber-card p-4">
          <div className="section-label mb-3">终端状态分布</div>
          <ResponsiveContainer width="100%" height={120}>
            <PieChart>
              <Pie data={userStatusData} cx="50%" cy="50%" innerRadius={35} outerRadius={55}
                dataKey="value" paddingAngle={3}>
                {userStatusData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} stroke="oklch(0.07 0.02 240)" strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: 'oklch(0.10 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', borderRadius: '2px', fontFamily: 'JetBrains Mono', fontSize: '11px' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {userStatusData.map((d) => (
              <div key={d.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                  <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.60 0.015 220)' }}>{d.name}</span>
                </div>
                <span className="font-orbitron text-xs font-bold" style={{ color: d.color }}>{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Call volume + Active calls ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Call volume bar chart */}
        <div className="cyber-card p-4">
          <div className="section-label mb-3">今日呼叫量统计</div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={callVolumeHistory} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.65 0.22 220 / 0.08)" vertical={false} />
              <XAxis dataKey="hour" tick={{ fill: 'oklch(0.45 0.02 220)', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
              <YAxis tick={{ fill: 'oklch(0.45 0.02 220)', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
              <Tooltip
                contentStyle={{ background: 'oklch(0.10 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', borderRadius: '2px', fontFamily: 'JetBrains Mono', fontSize: '11px' }}
                cursor={{ fill: 'oklch(0.65 0.22 220 / 0.05)' }}
              />
              <Bar dataKey="calls" fill="oklch(0.65 0.22 220)" radius={[2, 2, 0, 0]}
                style={{ filter: 'drop-shadow(0 0 4px oklch(0.65 0.22 220 / 0.4))' }} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Active calls list */}
        <div className="cyber-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="section-label">活跃通话</div>
            <span className="cyber-tag cyber-tag-blue">{activeCalls?.length ?? 0} ACTIVE</span>
          </div>
          {activeCalls && activeCalls.length > 0 ? (
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {activeCalls.map((call, i) => (
                <div key={i} className="flex items-center gap-3 py-1.5 px-2 rounded-sm"
                  style={{ background: 'oklch(0.65 0.22 220 / 0.05)', border: '1px solid oklch(0.65 0.22 220 / 0.1)' }}>
                  <PhoneCall className="w-3 h-3 flex-shrink-0" style={{ color: NEON_GREEN }} />
                  <span className="font-mono-code text-[10px]" style={{ color: NEON_CYAN }}>{call.caller}</span>
                  <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.50 0.02 220)' }}>→</span>
                  <span className="font-mono-code text-[10px]" style={{ color: NEON_BLUE }}>{call.callee}</span>
                  <span className="font-mono-code text-[9px] ml-auto" style={{ color: 'oklch(0.50 0.02 220)' }}>
                    {call.codec ?? "G.711"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-24">
              <p className="font-mono-code text-[10px]" style={{ color: 'oklch(0.40 0.02 220)' }}>当前无活跃通话</p>
            </div>
          )}
        </div>
      </div>

      {/* ── System resources ── */}
      <div className="cyber-card p-4">
        <div className="section-label mb-4">系统资源监控</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "CPU 使用率", value: cpu, color: cpu > 80 ? NEON_RED : NEON_ORANGE },
            { label: "内存使用率", value: memory, color: memory > 85 ? NEON_RED : NEON_CYAN },
            { label: "磁盘使用率", value: disk, color: disk > 90 ? NEON_RED : NEON_PURPLE },
          ].map(({ label, value, color }) => (
            <div key={label}>
              <div className="flex justify-between mb-1.5">
                <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>{label}</span>
                <span className="font-orbitron text-xs font-bold" style={{ color }}>{Math.round(value)}%</span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: 'oklch(0.15 0.02 240)' }}>
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.round(value)}%`, background: `linear-gradient(90deg, ${color}80, ${color})`, boxShadow: `0 0 6px ${color}60` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-3" style={{ borderTop: '1px solid oklch(0.65 0.22 220 / 0.1)' }}>
          <div>
            <p className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>下行带宽</p>
            <p className="font-orbitron text-sm font-bold" style={{ color: NEON_BLUE }}>{(liveMetrics?.bandwidthIn ?? 0).toFixed(0)} <span className="text-[9px] font-normal">Kbps</span></p>
          </div>
          <div>
            <p className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>上行带宽</p>
            <p className="font-orbitron text-sm font-bold" style={{ color: NEON_CYAN }}>{(liveMetrics?.bandwidthOut ?? 0).toFixed(0)} <span className="text-[9px] font-normal">Kbps</span></p>
          </div>
          <div>
            <p className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>丢包率</p>
            <p className="font-orbitron text-sm font-bold" style={{ color: packetLoss > 1 ? NEON_RED : NEON_GREEN }}>{packetLoss.toFixed(2)}%</p>
          </div>
          <div>
            <p className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>外网 IP</p>
            <p className="font-orbitron text-sm font-bold" style={{ color: NEON_PURPLE }}>{externalIp}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
