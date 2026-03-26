/* ============================================================
   SystemLogs — 系统日志 (Real API)
   ============================================================ */
import { useState, useEffect, useRef } from "react";
import { Terminal, Download, Trash2, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

const LEVEL_COLORS: Record<string, string> = {
  info:  'oklch(0.65 0.22 220)',
  warn:  'oklch(0.72 0.19 55)',
  error: 'oklch(0.62 0.24 25)',
  debug: 'oklch(0.55 0.02 220)',
  sip:   'oklch(0.72 0.18 195)',
  rtp:   'oklch(0.58 0.26 290)',
  rec:   'oklch(0.75 0.22 155)',
};

// Simulated log messages to inject into DB periodically
const FAKE_LOG_TEMPLATES = [
  { level: 'sip' as const, category: 'SIP', message: '[REGISTER] 1001@192.168.1.101 注册续期成功', source: 'kamailio' },
  { level: 'rtp' as const, category: 'RTP', message: '会话 CALL-001 码率 2048kbps 正常', source: 'rtpengine' },
  { level: 'info' as const, category: 'SYSTEM', message: '系统心跳检测正常，连接数: 2', source: 'monitor' },
  { level: 'sip' as const, category: 'SIP', message: '[OPTIONS] 收到 keepalive 来自 192.168.1.102', source: 'kamailio' },
  { level: 'rec' as const, category: 'REC', message: '写入帧 #4821 到 /data/rec/CALL-20260324-001.mp4', source: 'recorder' },
  { level: 'debug' as const, category: 'RTP', message: 'RTP 端口 10024 收到 UDP 包 1460 bytes', source: 'rtpengine' },
  { level: 'warn' as const, category: 'SIP', message: '[NOTIFY] 1002 状态更新: busy', source: 'kamailio' },
  { level: 'rtp' as const, category: 'RTP', message: '抖动缓冲区: 2ms，丢包率: 0.0%', source: 'rtpengine' },
  { level: 'info' as const, category: 'H323', message: 'H.323 终端 8001 注册到网守 GK-01', source: 'openh323' },
  { level: 'error' as const, category: 'REC', message: '录制磁盘写入延迟 >200ms，检查 I/O', source: 'recorder' },
];

export default function SystemLogs() {
  const [filter, setFilter] = useState<string>('ALL');
  const [autoScroll, setAutoScroll] = useState(true);
  const [search, setSearch] = useState('');
  const logRef = useRef<HTMLDivElement>(null);

  // 真实 Kamailio 日志（每 10 秒刷新）
  const { data: kamailioLogs = [], refetch: refetchKamailio } = trpc.logs.kamailio.useQuery(
    undefined,
    { refetchInterval: 10000 }
  );
  // 本地数据库日志（系统事件）
  const { data: dbLogs = [], refetch: refetchDb } = trpc.logs.list.useQuery(
    { limit: 100 },
    { refetchInterval: 10000 }
  );

  // 合并两类日志
  const logs = [
    ...kamailioLogs.map(l => ({
      id: l.id,
      level: l.level as string,
      category: l.category,
      message: l.message,
      source: l.source,
      createdAt: new Date(l.timestamp),
    })),
    ...dbLogs.map(l => ({
      id: l.id,
      level: l.level as string,
      category: l.category,
      message: l.message,
      source: l.source ?? 'system',
      createdAt: l.createdAt,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const refetch = () => { refetchKamailio(); refetchDb(); };

  // Auto-scroll
  useEffect(() => {
    if (autoScroll && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filtered = logs.filter(l => {
    if (filter !== 'ALL' && l.level.toUpperCase() !== filter) return false;
    if (search && !l.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleExport = () => {
    const text = filtered.map(l =>
      `[${new Date(l.createdAt).toISOString()}] [${l.level.toUpperCase()}] [${l.category}] ${l.message}`
    ).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sip-nexus-logs-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`已导出 ${filtered.length} 条日志`);
  };

  const FILTERS = ['ALL', 'SIP', 'RTP', 'REC', 'INFO', 'WARN', 'ERROR', 'DEBUG'];

  const levelCounts = logs.reduce<Record<string, number>>((acc, l) => {
    const k = l.level.toUpperCase();
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>系统日志</div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            实时日志流 · SIP 信令 · RTP 媒体 · 录制事件 · 系统事件
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="cyber-btn flex items-center gap-1.5" onClick={() => refetch()}>
            <RefreshCw className="w-3 h-3" /> 刷新
          </button>
          <button className="cyber-btn flex items-center gap-1.5" onClick={handleExport}>
            <Download className="w-3 h-3" /> 导出
          </button>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)}
              className="w-3 h-3 accent-blue-500" />
            <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>自动滚动</span>
          </label>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
        {['SIP', 'RTP', 'REC', 'INFO', 'WARN', 'ERROR', 'DEBUG'].map(lvl => (
          <div key={lvl} className="cyber-card p-2 text-center">
            <div className="font-orbitron text-xs font-bold" style={{ color: LEVEL_COLORS[lvl.toLowerCase()] || 'oklch(0.65 0.22 220)' }}>
              {levelCounts[lvl] || 0}
            </div>
            <div className="section-label mt-0.5">{lvl}</div>
          </div>
        ))}
      </div>

      {/* Filter + Search */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 flex-wrap">
          {FILTERS.map(f => (
            <button key={f}
              className="px-2 py-1 rounded-sm font-mono-code text-[10px] transition-all"
              style={{
                background: filter === f ? (LEVEL_COLORS[f.toLowerCase()] ? `${LEVEL_COLORS[f.toLowerCase()].replace(')', ' / 0.15)')}` : 'oklch(0.65 0.22 220 / 0.15)') : 'transparent',
                color: filter === f ? (LEVEL_COLORS[f.toLowerCase()] || 'oklch(0.65 0.22 220)') : 'oklch(0.50 0.02 220)',
                border: `1px solid ${filter === f ? (LEVEL_COLORS[f.toLowerCase()] || 'oklch(0.65 0.22 220)') + ' / 0.4)'.replace(')', '') : 'oklch(0.65 0.22 220 / 0.12)'}`,
              }}
              onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
          <Search className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.50 0.02 220)' }} />
          <input
            className="flex-1 px-2 py-1 font-mono-code text-[10px] rounded-sm"
            style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.2)', color: 'oklch(0.88 0.015 220)', outline: 'none' }}
            placeholder="搜索日志内容..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
          {filtered.length} / {logs.length} 条
        </span>
      </div>

      {/* Log terminal */}
      <div className="cyber-card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5"
          style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.15)', background: 'oklch(0.10 0.025 240)' }}>
          <Terminal className="w-3.5 h-3.5" style={{ color: 'oklch(0.65 0.22 220)' }} />
          <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.65 0.22 220)' }}>SIP NEXUS LOG STREAM</span>
          <span className="ml-auto flex items-center gap-1.5">
            <span className="status-dot online" style={{ width: 5, height: 5 }} />
            <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.75 0.22 155)' }}>LIVE</span>
          </span>
        </div>
        <div
          ref={logRef}
          className="overflow-y-auto font-mono-code text-[10px] leading-relaxed p-3 space-y-0.5"
          style={{ height: 420, background: 'oklch(0.07 0.02 240)' }}>
          {filtered.length === 0 ? (
            <div className="flex items-center justify-center h-full" style={{ color: 'oklch(0.40 0.02 220)' }}>
              暂无日志数据，等待系统事件...
            </div>
          ) : (
            filtered.map((log, i) => {
              const lvl = log.level.toUpperCase();
              const color = LEVEL_COLORS[log.level] || 'oklch(0.65 0.22 220)';
              const ts = new Date(log.createdAt).toLocaleTimeString('zh-CN', { hour12: false });
              return (
                <div key={log.id ?? i}
                  className="flex gap-2 px-2 py-0.5 rounded-sm hover:bg-white/[0.02] transition-colors"
                  style={{ borderLeft: `2px solid ${color}20` }}>
                  <span className="flex-shrink-0" style={{ color: 'oklch(0.40 0.02 220)', minWidth: 64 }}>{ts}</span>
                  <span className="flex-shrink-0 font-bold px-1 rounded-sm text-[9px]"
                    style={{ color, background: `${color.replace(')', ' / 0.12)')}`, minWidth: 40, textAlign: 'center' }}>
                    {lvl}
                  </span>
                  <span className="flex-shrink-0 text-[9px]"
                    style={{ color: 'oklch(0.50 0.02 220)', minWidth: 48 }}>
                    [{log.category}]
                  </span>
                  <span style={{ color: 'oklch(0.78 0.015 220)' }}>{log.message}</span>
                  {log.source && (
                    <span className="ml-auto flex-shrink-0 text-[9px]" style={{ color: 'oklch(0.38 0.02 220)' }}>
                      {log.source}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
