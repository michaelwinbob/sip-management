/* ============================================================
   AlertCenter — 告警通知中心 (Real API)
   Design: Cyberpunk Holographic Blueprint
   ============================================================ */
import { useState, useEffect, useRef } from "react";
import {
  AlertTriangle, XCircle, Info, CheckCircle, Bell, BellOff,
  Filter, RefreshCw, Clock, HardDrive, Radio, Video, Wifi, Server, Shield, CheckCheck
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

type AlertLevel = 'critical' | 'warning' | 'info' | 'resolved';
type AlertCategory = 'recording' | 'disk' | 'registration' | 'network' | 'system' | 'security';

const LEVEL_CONFIG = {
  critical: { label: '严重',   icon: XCircle,       color: 'oklch(0.62 0.24 25)',  bg: 'oklch(0.62 0.24 25 / 0.08)',  border: 'oklch(0.62 0.24 25 / 0.4)',  tag: 'cyber-tag-red' },
  warning:  { label: '警告',   icon: AlertTriangle, color: 'oklch(0.72 0.19 55)',  bg: 'oklch(0.72 0.19 55 / 0.08)',  border: 'oklch(0.72 0.19 55 / 0.4)',  tag: 'cyber-tag-orange' },
  info:     { label: '信息',   icon: Info,          color: 'oklch(0.65 0.22 220)', bg: 'oklch(0.65 0.22 220 / 0.06)', border: 'oklch(0.65 0.22 220 / 0.25)', tag: 'cyber-tag-blue' },
  resolved: { label: '已恢复', icon: CheckCircle,   color: 'oklch(0.75 0.22 155)', bg: 'oklch(0.75 0.22 155 / 0.06)', border: 'oklch(0.75 0.22 155 / 0.2)',  tag: 'cyber-tag-green' },
};

const CATEGORY_CONFIG: Record<AlertCategory, { label: string; icon: React.ElementType }> = {
  recording:    { label: '录制', icon: Video },
  disk:         { label: '磁盘', icon: HardDrive },
  registration: { label: '注册', icon: Radio },
  network:      { label: '网络', icon: Wifi },
  system:       { label: '系统', icon: Server },
  security:     { label: '安全', icon: Shield },
};

export default function AlertCenter() {
  const utils = trpc.useUtils();
  const [muted, setMuted] = useState(false);
  const [filter, setFilter] = useState<AlertLevel | 'all' | 'unacked'>('all');
  const [catFilter, setCatFilter] = useState<AlertCategory | 'all'>('all');
  const prevCountRef = useRef(0);

  const { data: alerts = [], isLoading } = trpc.alerts.list.useQuery({ limit: 100 }, { refetchInterval: 5000 });
  const { data: unacked = [] } = trpc.alerts.unacknowledged.useQuery(undefined, { refetchInterval: 5000 });

  const ackMut = trpc.alerts.acknowledge.useMutation({
    onSuccess: () => {
      utils.alerts.list.invalidate();
      utils.alerts.unacknowledged.invalidate();
      toast.success('告警已确认');
    },
  });
  const checkOfflineMut = trpc.alerts.checkOfflineAlerts.useMutation({
    onSuccess: (data) => {
      utils.alerts.list.invalidate();
      utils.alerts.unacknowledged.invalidate();
      if (data.alertsCreated > 0) {
        toast.error(`检测到 ${data.alertsCreated} 个关键分机离线`, {
          description: `离线分机: ${data.offline.join(', ')}`,
        });
      } else {
        toast.success('关键分机全部在线', { description: `已检查 ${data.checked} 个关键分机` });
      }
    },
    onError: () => toast.error('检查失败，请稍后重试'),
  });

  const ackAllMut = trpc.alerts.acknowledgeAll.useMutation({
    onSuccess: () => {
      utils.alerts.list.invalidate();
      utils.alerts.unacknowledged.invalidate();
      toast.success('所有告警已确认');
    },
  });

  // Notify on new alerts
  useEffect(() => {
    if (alerts.length > prevCountRef.current && !muted && prevCountRef.current > 0) {
      const newest = alerts[0];
      if (newest?.level === 'critical') {
        toast.error(`🚨 ${newest.title}`, { description: newest.message?.slice(0, 60) });
      } else if (newest?.level === 'warning') {
        toast.warning(`⚠️ ${newest.title}`, { description: newest.message?.slice(0, 60) });
      }
    }
    prevCountRef.current = alerts.length;
  }, [alerts.length, muted]);

  const filtered = alerts.filter(a => {
    const matchLevel = filter === 'all' ? true : filter === 'unacked' ? !a.acknowledgedAt : a.level === filter;
    const matchCat = catFilter === 'all' ? true : a.category === catFilter;
    return matchLevel && matchCat;
  });

  const criticalCount = unacked.filter(a => a.level === 'critical').length;
  const warningCount  = unacked.filter(a => a.level === 'warning').length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>告警通知中心</div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            未确认: <span style={{ color: unacked.length > 0 ? 'oklch(0.62 0.24 25)' : 'oklch(0.75 0.22 155)' }}>{unacked.length}</span> 条 · 自动刷新 5s
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMuted(m => !m)}
            className="cyber-btn flex items-center gap-1.5 py-1 px-2 text-[10px]"
            style={muted ? { borderColor: 'oklch(0.72 0.19 55 / 0.5)', color: 'oklch(0.72 0.19 55)' } : {}}>
            {muted ? <BellOff className="w-3 h-3" /> : <Bell className="w-3 h-3" />}
            {muted ? '已静音' : '通知中'}
          </button>
          <button onClick={() => { utils.alerts.list.invalidate(); utils.alerts.unacknowledged.invalidate(); }}
            className="cyber-btn flex items-center gap-1.5 py-1 px-2 text-[10px]">
            <RefreshCw className="w-3 h-3" /> 刷新
          </button>
          <button
            onClick={() => checkOfflineMut.mutate()}
            disabled={checkOfflineMut.isPending}
            className="cyber-btn flex items-center gap-1.5 py-1 px-2 text-[10px]"
            style={{ borderColor: 'oklch(0.62 0.24 25 / 0.5)', color: 'oklch(0.62 0.24 25)' }}
          >
            <Radio className="w-3 h-3" />
            {checkOfflineMut.isPending ? '检测中...' : '检查离线'}
          </button>
          <button onClick={() => ackAllMut.mutate()}
            disabled={unacked.length === 0 || ackAllMut.isPending}
            className="cyber-btn flex items-center gap-2">
            <CheckCheck className="w-3 h-3" /> 全部确认
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '严重告警', value: criticalCount, color: 'oklch(0.62 0.24 25)' },
          { label: '警告', value: warningCount, color: 'oklch(0.72 0.19 55)' },
          { label: '信息', value: unacked.filter(a => a.level === 'info').length, color: 'oklch(0.65 0.22 220)' },
          { label: '历史总计', value: alerts.length, color: 'oklch(0.72 0.18 195)' },
        ].map(s => (
          <div key={s.label} className="cyber-card p-3">
            <div className="section-label">{s.label}</div>
            <div className="font-orbitron text-xl font-bold mt-1" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <Filter className="w-3.5 h-3.5" style={{ color: 'oklch(0.45 0.02 220)' }} />
        <div className="flex gap-1.5 flex-wrap">
          {(['all', 'unacked', 'critical', 'warning', 'info', 'resolved'] as const).map(l => {
            const cfg = l === 'all' ? null : l === 'unacked' ? null : LEVEL_CONFIG[l];
            const isActive = filter === l;
            const activeColor = cfg?.color ?? 'oklch(0.65 0.22 220)';
            return (
              <button key={l} onClick={() => setFilter(l)}
                className="font-mono-code text-[10px] px-2.5 py-0.5 rounded-sm transition-all"
                style={{
                  background: isActive ? `${activeColor}18` : 'transparent',
                  border: `1px solid ${isActive ? activeColor : 'oklch(0.65 0.22 220 / 0.2)'}`,
                  color: isActive ? activeColor : 'oklch(0.55 0.02 220)',
                }}>
                {l === 'all' ? '全部' : l === 'unacked' ? '未确认' : cfg?.label ?? l}
              </button>
            );
          })}
        </div>
        <div className="flex gap-1.5 flex-wrap ml-2">
          {(['all', 'recording', 'disk', 'registration', 'network', 'system', 'security'] as const).map(c => {
            const isActive = catFilter === c;
            return (
              <button key={c} onClick={() => setCatFilter(c)}
                className="font-mono-code text-[9px] px-2 py-0.5 rounded-sm transition-all"
                style={{
                  background: isActive ? 'oklch(0.72 0.18 195 / 0.15)' : 'transparent',
                  border: `1px solid ${isActive ? 'oklch(0.72 0.18 195)' : 'oklch(0.65 0.22 220 / 0.15)'}`,
                  color: isActive ? 'oklch(0.72 0.18 195)' : 'oklch(0.50 0.02 220)',
                }}>
                {c === 'all' ? '全类别' : CATEGORY_CONFIG[c]?.label ?? c}
              </button>
            );
          })}
        </div>
      </div>

      {/* Alert list */}
      {isLoading ? (
        <div className="cyber-card p-8 text-center">
          <p className="font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>加载告警数据...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="cyber-card p-8 text-center">
          <CheckCircle className="w-8 h-8 mx-auto mb-3" style={{ color: 'oklch(0.75 0.22 155)' }} />
          <p className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
            {alerts.length === 0 ? '暂无告警记录，系统运行正常' : '当前过滤条件下无告警'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((alert) => {
            const cfg = LEVEL_CONFIG[alert.level as AlertLevel] ?? LEVEL_CONFIG.info;
            const catCfg = CATEGORY_CONFIG[alert.category as AlertCategory];
            const LevelIcon = cfg.icon;
            const CatIcon = catCfg?.icon ?? Server;
            const isUnacked = !alert.acknowledgedAt;
            return (
              <div key={alert.id}
                className="relative p-3.5 rounded-sm transition-all"
                style={{
                  background: cfg.bg,
                  border: `1px solid ${cfg.border}`,
                  boxShadow: alert.level === 'critical' && isUnacked
                    ? `0 0 16px ${cfg.color}20, inset 0 0 20px ${cfg.color}05`
                    : 'none',
                }}>
                {/* Critical pulse border */}
                {alert.level === 'critical' && isUnacked && (
                  <div className="absolute inset-0 rounded-sm pointer-events-none animate-neon-pulse"
                    style={{ border: `1px solid ${cfg.color}60` }} />
                )}
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <LevelIcon className="w-4 h-4"
                      style={{ color: cfg.color, filter: `drop-shadow(0 0 4px ${cfg.color}80)` }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-orbitron text-xs font-bold" style={{ color: cfg.color }}>{alert.title}</span>
                      <span className={`cyber-tag ${cfg.tag}`}>{cfg.label}</span>
                      {catCfg && (
                        <span className="cyber-tag cyber-tag-blue flex items-center gap-1">
                          <CatIcon className="w-2.5 h-2.5" /> {catCfg.label}
                        </span>
                      )}
                      {!isUnacked && <span className="cyber-tag cyber-tag-green">已确认</span>}
                    </div>
                    {alert.message && (
                      <div className="font-mono-code text-[10px] mb-2" style={{ color: 'oklch(0.70 0.015 220)' }}>
                        {alert.message}
                      </div>
                    )}
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" style={{ color: 'oklch(0.45 0.02 220)' }} />
                        <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
                          {new Date(alert.createdAt).toLocaleString('zh-CN')}
                        </span>
                      </div>
                      {alert.source && (
                        <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.40 0.02 220)' }}>
                          来源: {alert.source}
                        </span>
                      )}
                    </div>
                  </div>
                  {isUnacked && (
                    <button className="cyber-btn cyber-btn-success py-0.5 px-2 text-[9px] flex-shrink-0"
                      onClick={() => ackMut.mutate({ id: alert.id })}
                      disabled={ackMut.isPending}>
                      确认
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
