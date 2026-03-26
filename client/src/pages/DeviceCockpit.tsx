/* ============================================================
   DeviceCockpit — 设备驾驶舱
   Cyberpunk data cockpit: real-time call chain visualization,
   hardware metrics, multi-device monitoring
   ============================================================ */
import { useState, useEffect } from "react";
import { Activity, Cpu, HardDrive, Wifi, Video, Mic, CheckCircle, Circle, Loader, AlertCircle, Clock, Layers } from "lucide-react";
import { initialCallChains, formatDuration, type CallChainSession, type CallChainStep } from "@/lib/mockData";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { trpc } from "@/lib/trpc";

// ── Step status icon ──
function StepIcon({ status }: { status: CallChainStep['status'] }) {
  if (status === 'success')    return <CheckCircle className="w-4 h-4" style={{ color: 'oklch(0.75 0.22 155)', filter: 'drop-shadow(0 0 4px oklch(0.75 0.22 155 / 0.8))' }} />;
  if (status === 'processing') return <Loader className="w-4 h-4 animate-spin" style={{ color: 'oklch(0.72 0.19 55)', filter: 'drop-shadow(0 0 4px oklch(0.72 0.19 55 / 0.8))' }} />;
  if (status === 'error')      return <AlertCircle className="w-4 h-4" style={{ color: 'oklch(0.62 0.24 25)', filter: 'drop-shadow(0 0 4px oklch(0.62 0.24 25 / 0.8))' }} />;
  return <Circle className="w-4 h-4" style={{ color: 'oklch(0.35 0.02 220)' }} />;
}

// ── Single call chain card ──
function CallChainCard({ session, elapsed }: { session: CallChainSession; elapsed: number }) {
  const isRecording = session.recording;
  const borderColor = isRecording ? 'oklch(0.62 0.24 25 / 0.4)' : 'oklch(0.65 0.22 220 / 0.3)';

  return (
    <div className="cyber-card p-4" style={{ border: `1px solid ${borderColor}` }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`status-dot ${isRecording ? 'recording' : 'online'} animate-pulse-dot`} />
          <span className="font-orbitron text-xs font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>
            {session.callerName}
          </span>
          <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.50 0.02 220)' }}>
            ({session.callerExtension} · {session.callerIp})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isRecording && <span className="cyber-tag cyber-tag-red animate-pulse-dot">● REC</span>}
          <span className={`cyber-tag ${session.streamType === 'dual' ? 'cyber-tag-purple' : 'cyber-tag-blue'}`}>
            <Layers className="w-2.5 h-2.5" />
            {session.streamType === 'dual' ? '双流 H.239' : session.streamType === 'video' ? '视频流' : '音频流'}
          </span>
          <span className="font-orbitron text-sm font-bold" style={{ color: isRecording ? 'oklch(0.62 0.24 25)' : 'oklch(0.65 0.22 220)' }}>
            {formatDuration(elapsed)}
          </span>
        </div>
      </div>

      {/* Call chain steps */}
      <div className="relative">
        {/* Connecting line */}
        <div className="absolute left-[7px] top-4 bottom-4 w-px"
          style={{ background: 'linear-gradient(180deg, oklch(0.75 0.22 155 / 0.4), oklch(0.65 0.22 220 / 0.3), oklch(0.72 0.19 55 / 0.3))' }} />

        <div className="space-y-2">
          {session.steps.map((step, i) => (
            <div key={step.id} className="flex items-start gap-3 relative">
              {/* Step icon */}
              <div className="flex-shrink-0 z-10 bg-background">
                <StepIcon status={step.status} />
              </div>

              {/* Step content */}
              <div className={`flex-1 p-2 rounded-sm transition-all ${step.status === 'processing' ? 'animate-neon-pulse' : ''}`}
                style={{
                  background: step.status === 'success'
                    ? 'oklch(0.75 0.22 155 / 0.05)'
                    : step.status === 'processing'
                    ? 'oklch(0.72 0.19 55 / 0.08)'
                    : step.status === 'error'
                    ? 'oklch(0.62 0.24 25 / 0.08)'
                    : 'oklch(0.12 0.025 240 / 0.3)',
                  border: `1px solid ${
                    step.status === 'success' ? 'oklch(0.75 0.22 155 / 0.2)'
                    : step.status === 'processing' ? 'oklch(0.72 0.19 55 / 0.3)'
                    : step.status === 'error' ? 'oklch(0.62 0.24 25 / 0.2)'
                    : 'oklch(0.65 0.22 220 / 0.08)'
                  }`,
                }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-orbitron text-[10px] font-bold"
                      style={{
                        color: step.status === 'success' ? 'oklch(0.75 0.22 155)'
                          : step.status === 'processing' ? 'oklch(0.72 0.19 55)'
                          : step.status === 'error' ? 'oklch(0.62 0.24 25)'
                          : 'oklch(0.45 0.02 220)'
                      }}>
                      STEP {step.step} · {step.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {step.timestamp && (
                      <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.40 0.02 220)' }}>{step.timestamp}</span>
                    )}
                    {step.duration !== undefined && (
                      <span className="cyber-tag cyber-tag-cyan">{step.duration}ms</span>
                    )}
                    {step.status === 'processing' && (
                      <span className="cyber-tag cyber-tag-orange">进行中</span>
                    )}
                  </div>
                </div>
                <div className="font-mono-code text-[10px] mt-1" style={{ color: 'oklch(0.60 0.015 220)' }}>
                  {step.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recording file info */}
      {session.recordFile && (
        <div className="mt-3 pt-3 flex items-center gap-2"
          style={{ borderTop: '1px solid oklch(0.65 0.22 220 / 0.1)' }}>
          <Video className="w-3 h-3" style={{ color: 'oklch(0.62 0.24 25)' }} />
          <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
            录制文件: {session.recordFile}
          </span>
        </div>
      )}
    </div>
  );
}

// ── Hardware metrics mini chart ──
function MetricSparkline({ data, color, label, value, unit }: {
  data: number[]; color: string; label: string; value: number; unit: string;
}) {
  const chartData = data.map((v, i) => ({ i, v }));
  return (
    <div className="cyber-card p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="section-label">{label}</span>
        <span className="font-orbitron text-sm font-bold" style={{ color }}>{value}<span className="text-[9px] ml-0.5">{unit}</span></span>
      </div>
      <ResponsiveContainer width="100%" height={40}>
        <LineChart data={chartData} margin={{ top: 2, right: 2, left: -30, bottom: 0 }}>
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function DeviceCockpit() {
  const [chains, setChains] = useState<CallChainSession[]>(initialCallChains);
  const [cpuHistory, setCpuHistory] = useState<number[]>([]);
  const [memHistory, setMemHistory] = useState<number[]>([]);
  const [elapsedMap, setElapsedMap] = useState<Record<string, number>>({
    ch1: 864, ch2: 384,
  });

  // 真实系统指标（每 5 秒刷新）
  const { data: liveMetrics } = trpc.server.liveMetrics.useQuery(undefined, { refetchInterval: 5000 });

  // 将真实指标追加到历史图表
  useEffect(() => {
    if (!liveMetrics) return;
    setCpuHistory(h => [...h.slice(-19), liveMetrics.cpu]);
    setMemHistory(h => [...h.slice(-19), liveMetrics.memory]);
  }, [liveMetrics]);

  // 通话计时器（每秒更新）
  useEffect(() => {
    const t = setInterval(() => {
      setElapsedMap(prev => {
        const next = { ...prev };
        chains.forEach(c => { if (c.overallStatus === 'active') next[c.id] = (next[c.id] ?? 0) + 1; });
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [chains]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold text-glow-blue" style={{ color: 'oklch(0.65 0.22 220)' }}>
            设备驾驶舱
          </div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            实时监控所有设备呼叫链路 · 录播过程可视化 · 硬件状态
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="status-dot recording animate-pulse-dot" />
          <span className="font-orbitron text-xs font-bold" style={{ color: 'oklch(0.62 0.24 25)' }}>
            {chains.filter(c => c.recording).length} 路录制中
          </span>
          <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.50 0.02 220)' }}>·</span>
          <span className="font-orbitron text-xs font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>
            {chains.filter(c => c.overallStatus === 'active').length} 路通话中
          </span>
        </div>
      </div>

      {/* Hardware metrics row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricSparkline data={cpuHistory} color="oklch(0.65 0.22 220)" label="CPU 使用率" value={Math.round(liveMetrics?.cpu ?? 0)} unit="%" />
        <MetricSparkline data={memHistory} color="oklch(0.72 0.18 195)" label="内存使用率" value={Math.round(liveMetrics?.memory ?? 0)} unit="%" />
        <MetricSparkline data={[]} color="oklch(0.75 0.22 155)" label="磁盘使用率" value={liveMetrics?.disk ?? 0} unit="%" />
        <div className="cyber-card p-3">
          <div className="section-label mb-2">服务端口</div>
          <div className="space-y-1">
            {[
              { label: 'SIP', port: 'UDP:5060', ok: true },
              { label: 'H.323', port: 'TCP:1720', ok: true },
              { label: 'RTP', port: '10000-20000', ok: true },
            ].map(p => (
              <div key={p.label} className="flex items-center justify-between">
                <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{p.label}</span>
                <div className="flex items-center gap-1">
                  <span className={`status-dot ${p.ok ? 'online' : 'error'}`} style={{ width: 6, height: 6 }} />
                  <span className="font-mono-code text-[9px]" style={{ color: p.ok ? 'oklch(0.75 0.22 155)' : 'oklch(0.62 0.24 25)' }}>{p.port}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Call chain image banner */}
      <div className="relative overflow-hidden rounded-sm h-24"
        style={{ border: '1px solid oklch(0.65 0.22 220 / 0.25)' }}>
        <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/sip-call-chain_761c9a24.png"
          alt="call chain" className="absolute inset-0 w-full h-full object-cover opacity-50" />
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(90deg, oklch(0.07 0.02 240 / 0.8) 0%, transparent 40%, oklch(0.07 0.02 240 / 0.8) 100%)' }} />
        <div className="relative z-10 flex items-center h-full px-6">
          <div>
            <div className="font-orbitron text-sm font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>
              呼叫链路可视化
            </div>
            <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.55 0.02 220)' }}>
              终端 → SIP INVITE → 验证 → SDP协商 → NAT穿透 → RTP媒体 → 录制 → MP4文件
            </div>
          </div>
        </div>
      </div>

      {/* Active call chains */}
      <div className="section-label">活跃呼叫链路 ({chains.filter(c => c.overallStatus === 'active').length})</div>
      <div className="space-y-4">
        {chains.filter(c => c.overallStatus === 'active').map(session => (
          <CallChainCard
            key={session.id}
            session={session}
            elapsed={elapsedMap[session.id] ?? 0}
          />
        ))}
        {chains.filter(c => c.overallStatus === 'active').length === 0 && (
          <div className="cyber-card p-8 flex items-center justify-center">
            <div className="text-center">
              <Activity className="w-8 h-8 mx-auto mb-2" style={{ color: 'oklch(0.35 0.02 220)' }} />
              <div className="font-mono-code text-xs" style={{ color: 'oklch(0.40 0.02 220)' }}>暂无活跃呼叫</div>
            </div>
          </div>
        )}
      </div>

      {/* Stream quality monitor */}
      <div className="cyber-card p-4">
        <div className="section-label mb-3">媒体流质量监控</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {chains.filter(c => c.overallStatus === 'active').map(session => (
            <div key={session.id} className="p-3 rounded-sm"
              style={{ background: 'oklch(0.12 0.025 240 / 0.5)', border: '1px solid oklch(0.65 0.22 220 / 0.15)' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-orbitron text-[10px] font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>
                  {session.callerExtension} → {session.steps[0]?.detail.split('→')[1]?.trim().split('@')[0] ?? 'recorder'}
                </span>
                <span className="cyber-tag cyber-tag-green">正常</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { icon: Video, label: '视频', value: session.streamType !== 'audio' ? '2048 kbps' : 'N/A', color: 'oklch(0.65 0.22 220)' },
                  { icon: Mic, label: '音频', value: '128 kbps', color: 'oklch(0.72 0.18 195)' },
                  { icon: Wifi, label: '丢包', value: '0.1%', color: 'oklch(0.75 0.22 155)' },
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex items-center gap-1.5">
                      <Icon className="w-3 h-3 flex-shrink-0" style={{ color: item.color }} />
                      <div>
                        <div className="section-label">{item.label}</div>
                        <div className="font-orbitron text-[10px] font-bold" style={{ color: item.color }}>{item.value}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
