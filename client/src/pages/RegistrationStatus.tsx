/* ============================================================
   RegistrationStatus — SIP 注册状态 (Real-time Kamailio API)
   ============================================================ */
import { trpc } from "@/lib/trpc";
import { RefreshCw, MapPin, Clock, Signal, Server, Wifi, WifiOff, Monitor, Smartphone, Globe, Timer } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";

const NEON_BLUE   = 'oklch(0.65 0.22 220)';
const NEON_CYAN   = 'oklch(0.72 0.18 195)';
const NEON_GREEN  = 'oklch(0.75 0.22 155)';
const NEON_RED    = 'oklch(0.62 0.24 25)';

// 根据 User-Agent 判断设备类型图标
function getDeviceIcon(ua: string | null) {
  if (!ua) return <Monitor className="w-3 h-3" />;
  const u = ua.toLowerCase();
  if (u.includes('android') || u.includes('ios') || u.includes('iphone') || u.includes('mobile')) {
    return <Smartphone className="w-3 h-3" />;
  }
  return <Monitor className="w-3 h-3" />;
}

// 简化 User-Agent 显示
function formatUA(ua: string | null): string {
  if (!ua) return '未知设备';
  const m = ua.match(/^([^/\s]+)[/\s]([^\s(]+)/);
  if (m) return `${m[1]} ${m[2]}`;
  return ua.slice(0, 30);
}

// 计算在线时长（从注册时间到现在）
function calcOnlineDuration(registeredAt: Date | string | null): string {
  if (!registeredAt) return '—';
  const start = new Date(registeredAt).getTime();
  const now = Date.now();
  const diffMs = now - start;
  if (diffMs < 0) return '—';
  const secs = Math.floor(diffMs / 1000);
  const mins = Math.floor(secs / 60);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}天 ${hours % 24}小时`;
  if (hours > 0) return `${hours}小时 ${mins % 60}分`;
  if (mins > 0) return `${mins}分 ${secs % 60}秒`;
  return `${secs}秒`;
}

// 实时时钟 hook，每秒更新
function useTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return tick;
}

export default function RegistrationStatus() {
  const utils = trpc.useUtils();
  const tick = useTick(); // 每秒触发重渲染，更新在线时长
  const { data: regs = [], isLoading, dataUpdatedAt } = trpc.registrations.list.useQuery(
    undefined,
    { refetchInterval: 10000 }
  );
  const { data: serverInfo } = trpc.server.info.useQuery(undefined, { refetchInterval: 30000 });

  const online = regs.filter(r => r.status === "online");
  const offline = regs.filter(r => r.status === "offline");

  // 追踪上次在线分机，检测新注册/注销事件
  const prevOnlineIds = useRef<string[]>([]);
  const initialized = useRef(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  useEffect(() => {
    if (isLoading) return;
    const currentIds = online.map(r => r.extension);
    const prevIds = prevOnlineIds.current;

    if (initialized.current) {
      // 检测新注册
      for (const id of currentIds) {
        if (!prevIds.includes(id)) {
          const reg = online.find(r => r.extension === id);
          toast.success(`✅ 分机 ${id} 已注册上线`, {
            description: `来自 ${reg?.sourceIp ?? '未知 IP'} · ${formatUA(reg?.userAgent ?? null)}`,
            duration: 6000,
          });
        }
      }
      // 检测注销
      for (const id of prevIds) {
        if (!currentIds.includes(id)) {
          toast.error(`🔴 分机 ${id} 已离线`, { duration: 5000 });
        }
      }
    }

    initialized.current = true;
    prevOnlineIds.current = currentIds;
    setLastRefresh(new Date(dataUpdatedAt));
  }, [regs, isLoading, dataUpdatedAt]);

  const handleRefresh = () => {
    utils.registrations.list.invalidate();
    toast.success("注册状态已刷新");
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold" style={{ color: NEON_BLUE }}>SIP 注册状态</div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            实时监控所有 SIP 终端注册情况 · 自动刷新 10s
            {lastRefresh && (
              <span style={{ color: 'oklch(0.40 0.02 220)' }}>
                {' '}· 最后更新: {lastRefresh.toLocaleTimeString('zh-CN')}
              </span>
            )}
          </div>
        </div>
        <button className="cyber-btn flex items-center gap-2" onClick={handleRefresh}>
          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} /> 刷新
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="cyber-card p-3 flex items-center gap-3"
          style={{ border: `1px solid ${NEON_GREEN}44` }}>
          <div className="w-3 h-3 rounded-full flex-shrink-0 animate-pulse"
            style={{ background: NEON_GREEN, boxShadow: `0 0 8px ${NEON_GREEN}` }} />
          <div>
            <div className="section-label">已注册在线</div>
            <div className="font-orbitron text-2xl font-bold" style={{ color: NEON_GREEN }}>
              {online.length}
            </div>
          </div>
        </div>
        <div className="cyber-card p-3 flex items-center gap-3"
          style={{ border: `1px solid ${NEON_RED}44` }}>
          <div className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ background: NEON_RED, boxShadow: `0 0 6px ${NEON_RED}` }} />
          <div>
            <div className="section-label">离线账号</div>
            <div className="font-orbitron text-2xl font-bold" style={{ color: NEON_RED }}>
              {offline.length}
            </div>
          </div>
        </div>
        <div className="cyber-card p-3 flex items-center gap-3">
          <div className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ background: NEON_CYAN, boxShadow: `0 0 6px ${NEON_CYAN}` }} />
          <div>
            <div className="section-label">总账号数</div>
            <div className="font-orbitron text-2xl font-bold" style={{ color: NEON_CYAN }}>
              {regs.length}
            </div>
          </div>
        </div>
      </div>

      {/* Loading */}
      {isLoading && regs.length === 0 && (
        <div className="cyber-card p-8 text-center">
          <p className="font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
            正在从 SIP 服务器获取注册数据...
          </p>
        </div>
      )}

      {/* Online terminals */}
      {online.length > 0 && (
        <div className="cyber-card p-4">
          <div className="section-label mb-3 flex items-center gap-2">
            <Wifi className="w-3.5 h-3.5" style={{ color: NEON_GREEN }} />
            <span style={{ color: NEON_GREEN }}>在线终端</span>
            <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
              ({online.length})
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {online.map((reg, i) => (
              <div key={reg.id} className="p-3 rounded-sm animate-slide-in"
                style={{
                  background: 'oklch(0.10 0.04 155 / 0.25)',
                  border: `1px solid ${NEON_GREEN}55`,
                  animationDelay: `${i * 60}ms`
                }}>
                {/* 分机号 + 状态 */}
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    {/* 绿色在线指示灯 */}
                    <div className="w-2.5 h-2.5 rounded-full animate-pulse flex-shrink-0"
                      style={{ background: NEON_GREEN, boxShadow: `0 0 6px ${NEON_GREEN}` }} />
                    <span className="font-orbitron text-sm font-bold" style={{ color: NEON_GREEN }}>
                      {reg.extension}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full"
                    style={{ background: `${NEON_GREEN}22`, border: `1px solid ${NEON_GREEN}66` }}>
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: NEON_GREEN }} />
                    <span className="font-mono-code text-[9px] font-bold" style={{ color: NEON_GREEN }}>
                      在线
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {/* 在线时长 */}
                  <div className="flex items-center gap-1.5">
                    <Timer className="w-2.5 h-2.5 flex-shrink-0" style={{ color: NEON_GREEN }} />
                    <span className="font-mono-code text-[10px] font-semibold" style={{ color: NEON_GREEN }}>
                      在线 {calcOnlineDuration(reg.updatedAt)}
                    </span>
                  </div>

                  {/* 设备 + UA */}
                  <div className="flex items-center gap-1.5">
                    <span style={{ color: 'oklch(0.55 0.02 220)' }}>
                      {getDeviceIcon(reg.userAgent)}
                    </span>
                    <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.60 0.02 220)' }}>
                      {formatUA(reg.userAgent)}
                    </span>
                  </div>

                  {/* 来源 IP */}
                  {reg.sourceIp && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-2.5 h-2.5 flex-shrink-0" style={{ color: 'oklch(0.50 0.02 220)' }} />
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
                        {reg.sourceIp}:{reg.sourcePort ?? 5060}
                      </span>
                      {reg.transport && (
                        <span className="font-mono-code text-[9px] px-1 rounded"
                          style={{ background: 'oklch(0.65 0.22 220 / 0.15)', color: NEON_BLUE }}>
                          {reg.transport}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 注册时间 */}
                  {reg.updatedAt && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-2.5 h-2.5 flex-shrink-0" style={{ color: 'oklch(0.45 0.02 220)' }} />
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.50 0.02 220)' }}>
                        {new Date(reg.updatedAt).toLocaleString("zh-CN")}
                      </span>
                    </div>
                  )}
                </div>

                {/* 到期时间 */}
                {reg.expiresAt && (
                  <div className="mt-2 pt-2" style={{ borderTop: `1px solid ${NEON_GREEN}22` }}>
                    <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.40 0.02 220)' }}>
                      到期: {new Date(reg.expiresAt).toLocaleTimeString("zh-CN")}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Offline accounts */}
      {offline.length > 0 && (
        <div className="cyber-card p-4">
          <div className="section-label mb-3 flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5" style={{ color: NEON_RED }} />
            <span style={{ color: NEON_RED }}>离线账号</span>
            <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
              ({offline.length})
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-2">
            {offline.map(reg => (
              <div key={reg.id} className="flex items-center gap-2 p-2.5 rounded-sm"
                style={{
                  background: 'oklch(0.10 0.03 25 / 0.2)',
                  border: `1px solid ${NEON_RED}33`
                }}>
                {/* 红色离线指示灯 */}
                <div className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: NEON_RED, boxShadow: `0 0 4px ${NEON_RED}` }} />
                <span className="font-orbitron text-xs" style={{ color: NEON_RED }}>
                  {reg.extension}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && online.length === 0 && offline.length === 0 && (
        <div className="cyber-card p-8 text-center">
          <Server className="w-8 h-8 mx-auto mb-3" style={{ color: 'oklch(0.35 0.02 220)' }} />
          <p className="font-mono-code text-[10px]" style={{ color: 'oklch(0.40 0.02 220)' }}>暂无注册记录</p>
          <p className="font-mono-code text-[9px] mt-1" style={{ color: 'oklch(0.35 0.02 220)' }}>
            当 SIP 终端注册后，状态将显示在此处
          </p>
        </div>
      )}

      {/* SIP server config */}
      <div className="cyber-card p-4">
        <div className="section-label mb-3">SIP 服务器配置</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: '监听地址', value: `0.0.0.0:${serverInfo?.sipPort ?? 5060}` },
            { label: '公网 IP', value: (serverInfo as any)?.externalIp ?? '115.190.186.60' },
            { label: '传输协议', value: 'UDP / TCP' },
            { label: '注册有效期', value: '3600 秒' },
            { label: 'STUN/TURN', value: '115.190.186.60:3478' },
            { label: 'RTP 端口范围', value: '10000 - 20000' },
            { label: '认证方式', value: 'Digest Auth' },
            { label: '数据来源', value: 'Kamailio location' },
          ].map(item => (
            <div key={item.label} className="p-2.5 rounded-sm"
              style={{ background: 'oklch(0.12 0.025 240 / 0.5)', border: '1px solid oklch(0.65 0.22 220 / 0.12)' }}>
              <div className="section-label mb-1">{item.label}</div>
              <div className="font-mono-code text-xs" style={{ color: NEON_CYAN }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
