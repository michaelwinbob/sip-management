/* ============================================================
   NetworkTunnel — 网络穿透配置
   ============================================================ */
import { useState, useEffect, useRef } from "react";
import { Network, Globe, Shield, Wifi, ArrowRight, CheckCircle, XCircle, Settings, Loader2, Radar } from "lucide-react";
import { formatBytes } from "@/lib/mockData";
import { toast } from "sonner";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { trpc } from "@/lib/trpc";

export default function NetworkTunnel() {
  const { data: serverInfo, isLoading: infoLoading } = trpc.server.info.useQuery();
  const { data: configData, isLoading: configLoading, refetch: refetchConfig } = trpc.server.config.useQuery();
  const setConfigMutation = trpc.server.setConfig.useMutation({
    onSuccess: () => { refetchConfig(); toast.success('NAT 穿透配置已保存'); setEditing(false); },
  });

  // Build config map from DB
  const cfgMap: Record<string, string> = {};
  if (configData) configData.forEach((c: { key: string; value: string | null }) => { if (c.value) cfgMap[c.key] = c.value; });

  const natConfig = {
    enabled: true,
    publicIp: cfgMap['external.ip'] || serverInfo?.ip || '获取中...',
    stunServer: cfgMap['stun.server'] || serverInfo?.stunServer?.split(':')[0] || 'stun.l.google.com',
    stunPort: cfgMap['stun.port'] || '3478',
    turnServer: cfgMap['turn.server'] || '',
    turnPort: cfgMap['turn.port'] || '3478',
    rtpPortMin: cfgMap['rtp.port.min'] || '10000',
    rtpPortMax: cfgMap['rtp.port.max'] || '20000',
    keepAliveInterval: cfgMap['sip.keepalive'] || '30',
  };

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ ...natConfig });

  // 真实带宽数据
  const { data: liveMetrics } = trpc.server.liveMetrics.useQuery(undefined, { refetchInterval: 5000 });

  const interfaces = [
    {
      name: 'eth0 (公网)',
      type: 'public',
      ip: serverInfo?.ip || '115.190.186.60',
      status: liveMetrics?.kamailioActive ? 'up' : 'down',
      rxRate: Math.round((liveMetrics?.networkRxBytes ?? 0) / 1024 / 1024 * 8),
      txRate: Math.round((liveMetrics?.networkTxBytes ?? 0) / 1024 / 1024 * 8),
      rxBytes: liveMetrics?.networkRxBytes ?? 0,
      txBytes: liveMetrics?.networkTxBytes ?? 0,
    },
    {
      name: 'lo (内网)',
      type: 'private',
      ip: '192.168.10.83',
      status: 'up',
      rxRate: 0, txRate: 0, rxBytes: 0, txBytes: 0,
    },
  ];
  const [bwData, setBwData] = useState<Array<{ t: string; rx: number; tx: number }>>([]);
  const prevRxRef = useRef<number>(0);
  const prevTxRef = useRef<number>(0);
  useEffect(() => {
    if (!liveMetrics || liveMetrics.networkRxBytes === undefined) return;
    const rxDiff = Math.max(0, liveMetrics.networkRxBytes - prevRxRef.current);
    const txDiff = Math.max(0, liveMetrics.networkTxBytes - prevTxRef.current);
    prevRxRef.current = liveMetrics.networkRxBytes;
    prevTxRef.current = liveMetrics.networkTxBytes;
    const rxKbps = Math.round(rxDiff / 5 * 8 / 1024);
    const txKbps = Math.round(txDiff / 5 * 8 / 1024);
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
    setBwData(prev => [...prev.slice(-11), { t, rx: rxKbps, tx: txKbps }]);
  }, [liveMetrics]);

  // Port probe state
  const [probeHost, setProbeHost] = useState(serverInfo?.ip || '115.190.186.60');
  const [probeResults, setProbeResults] = useState<Array<{ port: number; label: string; protocol: string; reachable: boolean; latencyMs: number }> | null>(null);
  const probeAllMutation = trpc.server.probeAllPorts.useMutation({
    onSuccess: (data) => { setProbeResults(data); toast.success('端口探测完成'); },
    onError: () => toast.error('端口探测失败'),
  });

  const handleSave = () => {
    const entries = [
      { key: 'stun.server', value: editForm.stunServer, category: 'network', description: 'STUN 服务器' },
      { key: 'stun.port', value: editForm.stunPort, category: 'network', description: 'STUN 端口' },
      { key: 'turn.server', value: editForm.turnServer, category: 'network', description: 'TURN 服务器' },
      { key: 'turn.port', value: editForm.turnPort, category: 'network', description: 'TURN 端口' },
      { key: 'rtp.port.min', value: editForm.rtpPortMin, category: 'rtp', description: 'RTP 最小端口' },
      { key: 'rtp.port.max', value: editForm.rtpPortMax, category: 'rtp', description: 'RTP 最大端口' },
      { key: 'sip.keepalive', value: editForm.keepAliveInterval, category: 'sip', description: '保活间隔' },
    ];
    entries.forEach(e => setConfigMutation.mutate(e));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>网络穿透配置</div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            NAT 穿透 · STUN/TURN · RTP 端口映射 · 内外网互通
          </div>
        </div>
        <button className="cyber-btn flex items-center gap-2" onClick={() => setEditing(e => !e)}>
          <Settings className="w-3 h-3" /> {editing ? '取消编辑' : '编辑配置'}
        </button>
      </div>

      {/* Network topology visual */}
      <div className="cyber-card p-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 pointer-events-none"
          style={{ backgroundImage: 'url(https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/sip-network-topology_a14acd5c.png)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="relative z-10">
          <div className="section-label mb-4">网络拓扑</div>
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
            {/* Internal LAN */}
            <div className="flex flex-col items-center gap-2 min-w-[100px]">
              <div className="w-12 h-12 rounded-sm flex items-center justify-center"
                style={{ background: 'oklch(0.65 0.22 220 / 0.15)', border: '1px solid oklch(0.65 0.22 220 / 0.4)' }}>
                <Wifi className="w-5 h-5" style={{ color: 'oklch(0.65 0.22 220)' }} />
              </div>
              <div className="text-center">
                <div className="font-mono-code text-[10px] font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>内网终端</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>192.168.x.x</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>1001 / 1002 / 1003</div>
              </div>
            </div>

            {/* Arrow + NAT */}
            <div className="flex flex-col items-center gap-1 flex-1 min-w-[80px]">
              <div className="flex items-center gap-1 w-full">
                <div className="flex-1 h-px" style={{ background: 'oklch(0.65 0.22 220 / 0.4)' }} />
                <ArrowRight className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.65 0.22 220)' }} />
              </div>
              <span className="cyber-tag cyber-tag-orange">NAT</span>
              <div className="flex items-center gap-1 w-full">
                <ArrowRight className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.65 0.22 220)' }} />
                <div className="flex-1 h-px" style={{ background: 'oklch(0.65 0.22 220 / 0.4)' }} />
              </div>
            </div>

            {/* SIP Server */}
            <div className="flex flex-col items-center gap-2 min-w-[110px]">
              <div className="w-14 h-14 rounded-sm flex items-center justify-center animate-neon-pulse"
                style={{ background: 'oklch(0.65 0.22 220 / 0.2)', border: '2px solid oklch(0.65 0.22 220 / 0.7)' }}>
                <Shield className="w-6 h-6" style={{ color: 'oklch(0.65 0.22 220)' }} />
              </div>
              <div className="text-center">
                <div className="font-mono-code text-[10px] font-bold text-glow-blue" style={{ color: 'oklch(0.65 0.22 220)' }}>SIP 服务器</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.72 0.18 195)' }}>47.100.88.22</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>UDP:5060 / TCP:1720</div>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex flex-col items-center gap-1 flex-1 min-w-[80px]">
              <div className="flex items-center gap-1 w-full">
                <div className="flex-1 h-px" style={{ background: 'oklch(0.72 0.18 195 / 0.4)' }} />
                <ArrowRight className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.72 0.18 195)' }} />
              </div>
              <span className="cyber-tag cyber-tag-cyan">RTP 中继</span>
              <div className="flex items-center gap-1 w-full">
                <ArrowRight className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.72 0.18 195)' }} />
                <div className="flex-1 h-px" style={{ background: 'oklch(0.72 0.18 195 / 0.4)' }} />
              </div>
            </div>

            {/* Recording server */}
            <div className="flex flex-col items-center gap-2 min-w-[100px]">
              <div className="w-12 h-12 rounded-sm flex items-center justify-center"
                style={{ background: 'oklch(0.62 0.24 25 / 0.15)', border: '1px solid oklch(0.62 0.24 25 / 0.4)' }}>
                <Network className="w-5 h-5" style={{ color: 'oklch(0.62 0.24 25)' }} />
              </div>
              <div className="text-center">
                <div className="font-mono-code text-[10px] font-bold" style={{ color: 'oklch(0.62 0.24 25)' }}>录播服务器</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>recorder@5060</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>RTP 10000-20000</div>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex flex-col items-center gap-1 flex-1 min-w-[60px]">
              <div className="flex items-center gap-1 w-full">
                <div className="flex-1 h-px" style={{ background: 'oklch(0.58 0.26 290 / 0.4)' }} />
                <ArrowRight className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.58 0.26 290)' }} />
              </div>
              <span className="cyber-tag cyber-tag-purple">公网</span>
              <div className="flex items-center gap-1 w-full">
                <ArrowRight className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.58 0.26 290)' }} />
                <div className="flex-1 h-px" style={{ background: 'oklch(0.58 0.26 290 / 0.4)' }} />
              </div>
            </div>

            {/* External */}
            <div className="flex flex-col items-center gap-2 min-w-[100px]">
              <div className="w-12 h-12 rounded-sm flex items-center justify-center"
                style={{ background: 'oklch(0.58 0.26 290 / 0.15)', border: '1px solid oklch(0.58 0.26 290 / 0.4)' }}>
                <Globe className="w-5 h-5" style={{ color: 'oklch(0.58 0.26 290)' }} />
              </div>
              <div className="text-center">
                <div className="font-mono-code text-[10px] font-bold" style={{ color: 'oklch(0.58 0.26 290)' }}>外网终端</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>任意公网 IP</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>SIP 注册接入</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* NAT Config */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="cyber-card p-4">
          <div className="section-label mb-3">NAT 穿透配置</div>
          {editing ? (
            <div className="space-y-3">
              {[
                { label: '公网 IP', key: 'publicIp' },
                { label: 'STUN 服务器', key: 'stunServer' },
                { label: 'STUN 端口', key: 'stunPort' },
                { label: 'TURN 服务器', key: 'turnServer' },
                { label: 'TURN 端口', key: 'turnPort' },
                { label: 'RTP 起始端口', key: 'rtpPortMin' },
                { label: 'RTP 结束端口', key: 'rtpPortMax' },
                { label: '保活间隔(秒)', key: 'keepAliveInterval' },
              ].map(f => (
                <div key={f.key} className="flex items-center gap-3">
                  <span className="font-mono-code text-[10px] w-28 flex-shrink-0" style={{ color: 'oklch(0.55 0.02 220)' }}>{f.label}</span>
                  <input
                    className="flex-1 px-2 py-1 font-mono-code text-xs rounded-sm"
                    style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)', outline: 'none' }}
                    value={String((editForm as Record<string, unknown>)[f.key])}
                    onChange={e => setEditForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <button className="cyber-btn cyber-btn-success" onClick={handleSave}>保存配置</button>
                <button className="cyber-btn cyber-btn-danger" onClick={() => setEditing(false)}>取消</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {[
                { label: 'NAT 穿透', value: natConfig.enabled ? '已启用' : '已禁用', color: natConfig.enabled ? 'oklch(0.75 0.22 155)' : 'oklch(0.62 0.24 25)' },
                { label: '公网 IP', value: natConfig.publicIp, color: 'oklch(0.72 0.18 195)' },
                { label: 'STUN 服务器', value: `${natConfig.stunServer}:${natConfig.stunPort}`, color: 'oklch(0.65 0.22 220)' },
                { label: 'TURN 服务器', value: `${natConfig.turnServer}:${natConfig.turnPort}`, color: 'oklch(0.65 0.22 220)' },
                { label: 'RTP 端口范围', value: `${natConfig.rtpPortMin} - ${natConfig.rtpPortMax}`, color: 'oklch(0.72 0.18 195)' },
                { label: '保活间隔', value: `${natConfig.keepAliveInterval}s`, color: 'oklch(0.65 0.22 220)' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.08)' }}>
                  <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>{item.label}</span>
                  <span className="font-mono-code text-xs font-bold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Network interfaces */}
        <div className="cyber-card p-4">
          <div className="section-label mb-3">网络接口状态</div>
          <div className="space-y-3">
            {interfaces.map(iface => (
              <div key={iface.name} className="p-3 rounded-sm"
                style={{ background: 'oklch(0.12 0.025 240 / 0.5)', border: `1px solid ${iface.type === 'public' ? 'oklch(0.58 0.26 290 / 0.3)' : 'oklch(0.65 0.22 220 / 0.2)'}` }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`status-dot ${iface.status === 'up' ? 'online' : 'offline'}`} />
                    <span className="font-mono-code text-xs font-bold" style={{ color: 'oklch(0.80 0.015 220)' }}>{iface.name}</span>
                  </div>
                  <span className={`cyber-tag ${iface.type === 'public' ? 'cyber-tag-purple' : 'cyber-tag-blue'}`}>
                    {iface.type === 'public' ? '公网' : '内网'}
                  </span>
                </div>
                <div className="font-orbitron text-xs font-bold mb-2" style={{ color: 'oklch(0.72 0.18 195)' }}>{iface.ip}</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="section-label">下行速率</div>
                    <div className="font-orbitron text-xs font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>{iface.rxRate} kbps</div>
                    <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>总计 {formatBytes(iface.rxBytes)}</div>
                  </div>
                  <div>
                    <div className="section-label">上行速率</div>
                    <div className="font-orbitron text-xs font-bold" style={{ color: 'oklch(0.72 0.18 195)' }}>{iface.txRate} kbps</div>
                    <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>总计 {formatBytes(iface.txBytes)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bandwidth chart */}
      <div className="cyber-card p-4">
        <div className="section-label mb-3">RTP 媒体流带宽</div>
        <ResponsiveContainer width="100%" height={140}>
          <AreaChart data={bwData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="rxG2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.65 0.22 220)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="oklch(0.65 0.22 220)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="txG2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.72 0.18 195)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="oklch(0.72 0.18 195)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.65 0.22 220 / 0.08)" />
            <XAxis dataKey="t" tick={{ fill: 'oklch(0.45 0.02 220)', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
            <YAxis tick={{ fill: 'oklch(0.45 0.02 220)', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
            <Tooltip contentStyle={{ background: 'oklch(0.10 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', borderRadius: '2px', fontFamily: 'JetBrains Mono', fontSize: '11px' }} />
            <Area type="monotone" dataKey="rx" stroke="oklch(0.65 0.22 220)" strokeWidth={1.5} fill="url(#rxG2)" />
            <Area type="monotone" dataKey="tx" stroke="oklch(0.72 0.18 195)" strokeWidth={1.5} fill="url(#txG2)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Port status */}
      <div className="cyber-card p-4">
        <div className="section-label mb-3">端口监听状态</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { port: 'UDP 5060', service: 'SIP 信令', status: 'up', color: 'oklch(0.75 0.22 155)' },
            { port: 'TCP 1720', service: 'H.323 信令', status: 'up', color: 'oklch(0.75 0.22 155)' },
            { port: 'TCP 8080', service: 'Web 后台', status: 'up', color: 'oklch(0.75 0.22 155)' },
            { port: 'UDP 10000-20000', service: 'RTP 媒体', status: 'up', color: 'oklch(0.75 0.22 155)' },
            { port: 'UDP 3478', service: 'STUN/TURN', status: 'up', color: 'oklch(0.75 0.22 155)' },
            { port: 'TCP 443', service: 'TLS SIP', status: 'up', color: 'oklch(0.75 0.22 155)' },
          ].map(p => (
            <div key={p.port} className="flex items-center gap-2 p-2 rounded-sm"
              style={{ background: 'oklch(0.12 0.025 240 / 0.5)', border: '1px solid oklch(0.65 0.22 220 / 0.12)' }}>
              <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: p.color }} />
              <div>
                <div className="font-orbitron text-[10px] font-bold" style={{ color: p.color }}>{p.port}</div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{p.service}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Real-time Port Probe */}
      <div className="cyber-card p-4">
        <div className="section-label mb-3 flex items-center gap-2">
          <Radar className="w-3.5 h-3.5" style={{ color: 'oklch(0.65 0.22 220)' }} />
          实时端口连通性检测
        </div>
        <div className="flex gap-2 mb-4">
          <input
            className="cyber-input flex-1 text-xs"
            value={probeHost}
            onChange={e => setProbeHost(e.target.value)}
            placeholder="目标 IP 或域名"
          />
          <button
            className="cyber-btn flex items-center gap-1.5"
            onClick={() => probeAllMutation.mutate({ host: probeHost })}
            disabled={probeAllMutation.isPending}
          >
            {probeAllMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Radar className="w-3 h-3" />}
            {probeAllMutation.isPending ? '探测中...' : '开始探测'}
          </button>
        </div>
        {probeResults && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {probeResults.map(r => (
              <div key={r.port} className="p-2 rounded-sm flex flex-col gap-1"
                style={{ background: r.reachable ? 'oklch(0.75 0.22 155 / 0.08)' : 'oklch(0.65 0.22 0 / 0.08)', border: `1px solid ${r.reachable ? 'oklch(0.75 0.22 155 / 0.35)' : 'oklch(0.65 0.22 0 / 0.25)'}` }}>
                <div className="flex items-center gap-1">
                  {r.reachable
                    ? <CheckCircle className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.75 0.22 155)' }} />
                    : <XCircle className="w-3 h-3 flex-shrink-0" style={{ color: 'oklch(0.65 0.22 0)' }} />}
                  <span className="font-orbitron text-[10px] font-bold" style={{ color: r.reachable ? 'oklch(0.75 0.22 155)' : 'oklch(0.65 0.22 0)' }}>
                    :{r.port}
                  </span>
                </div>
                <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{r.label}</div>
                <div className="font-mono-code text-[9px]" style={{ color: r.reachable ? 'oklch(0.65 0.22 155)' : 'oklch(0.45 0.02 220)' }}>
                  {r.reachable ? `${r.latencyMs}ms` : '不可达'}
                </div>
              </div>
            ))}
          </div>
        )}
        {!probeResults && !probeAllMutation.isPending && (
          <div className="text-center py-6 font-mono-code text-[11px]" style={{ color: 'oklch(0.40 0.02 220)' }}>
            点击「开始探测」检测 SIP/H.323/STUN 等关键端口的连通状态
          </div>
        )}
        {probeAllMutation.isPending && (
          <div className="text-center py-6 font-mono-code text-[11px] flex items-center justify-center gap-2" style={{ color: 'oklch(0.65 0.22 220)' }}>
            <Loader2 className="w-4 h-4 animate-spin" /> 正在探测 {probeHost} 的 10 个关键端口...
          </div>
        )}
      </div>
    </div>
  );
}
