/* ============================================================
   DashboardLayout — Cyberpunk Holographic Blueprint
   Left sidebar (collapsible) + Top status bar + Main content
   ============================================================ */
import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Users, Radio, Video, Network,
  FileText, Activity, ChevronLeft, ChevronRight,
  Wifi, AlertTriangle, Server, Clock, Cpu, Monitor, Bell, Home, Phone, Disc, Stethoscope
} from "lucide-react";
import { initialSystemMetrics, formatUptime } from "@/lib/mockData";

const NAV_ITEMS = [
  { path: "/dashboard",            icon: LayoutDashboard, label: "总览仪表盘",    badge: null,     badgeType: 'info' },
  { path: "/dashboard/cockpit",     icon: Activity,        label: "设备驾驶舱",    badge: "LIVE",   badgeType: 'live' },
  { path: "/dashboard/accounts",    icon: Users,           label: "SIP 账号管理",  badge: null,     badgeType: 'info' },
  { path: "/dashboard/h323",        icon: Monitor,         label: "H.323 网守",    badge: null,     badgeType: 'info' },
  { path: "/h323",                   icon: Cpu,             label: "H.323 驾驶舱",  badge: "NEW",    badgeType: 'live' },
  { path: "/dashboard/registration",icon: Radio,           label: "注册状态",      badge: "3",      badgeType: 'count' },
  { path: "/dashboard/recording",   icon: Video,           label: "录播管理",      badge: "1",      badgeType: 'count' },
  { path: "/dashboard/recorder",    icon: Disc,            label: "录播并发驾驶舱", badge: "LIVE",   badgeType: 'live' },
  { path: "/dashboard/network",     icon: Network,         label: "网络穿透",      badge: null,     badgeType: 'info' },
  { path: "/dashboard/alerts",      icon: Bell,            label: "告警通知中心",  badge: "2",      badgeType: 'alert' },
  { path: "/dashboard/calls",       icon: Phone,           label: "通话记录",      badge: null,     badgeType: 'info' },
  { path: "/dashboard/logs",        icon: FileText,        label: "系统日志",      badge: null,     badgeType: 'info' },
  { path: "/dashboard/diagnostic",  icon: Stethoscope,     label: "诊断测试中心",  badge: "NEW",    badgeType: 'live' },
];

// Alert count simulated state — shared via prop drilling from DashboardLayout
let _alertCount = 2;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();
  const [time, setTime] = useState(new Date());
  const [uptime, setUptime] = useState(initialSystemMetrics.uptime);
  const [alertCount, setAlertCount] = useState(2);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
      setUptime(u => u + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Simulate alert count changes
  useEffect(() => {
    const t = setInterval(() => {
      if (Math.random() > 0.7) {
        setAlertCount(c => Math.min(c + 1, 99));
      }
    }, 6000);
    return () => clearInterval(t);
  }, []);

  const timeStr = time.toLocaleTimeString('zh-CN', { hour12: false });
  const dateStr = time.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });

  const navItemsWithDynamic = NAV_ITEMS.map(item => {
    if (item.path === '/alerts') return { ...item, badge: alertCount > 0 ? String(alertCount) : null };
    return item;
  });

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background grid-bg animate-grid-move relative">
      {/* Global scanlines */}
      <div className="pointer-events-none fixed inset-0 z-50"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, oklch(0 0 0 / 0.03) 2px, oklch(0 0 0 / 0.03) 4px)'
        }}
      />

      {/* ── Sidebar ── */}
      <aside
        className="relative flex flex-col flex-shrink-0 h-full transition-all duration-300 ease-in-out z-20"
        style={{
          width: collapsed ? 64 : 240,
          background: 'oklch(0.08 0.022 240 / 0.95)',
          borderRight: '1px solid oklch(0.65 0.22 220 / 0.2)',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Sidebar background image overlay */}
        <div className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundImage: 'url(https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/sip-hero-bg_b6ccf67c.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}
        />

        {/* Logo area */}
        <div className="relative flex items-center gap-3 px-4 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.15)' }}>
          <div className="relative flex-shrink-0 w-8 h-8">
            <div className="absolute inset-0 rounded-sm animate-neon-pulse"
              style={{ background: 'oklch(0.65 0.22 220 / 0.15)', border: '1px solid oklch(0.65 0.22 220 / 0.6)' }} />
            <Server className="absolute inset-0 m-auto w-4 h-4" style={{ color: 'oklch(0.65 0.22 220)' }} />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="font-orbitron text-xs font-bold tracking-widest leading-tight"
                style={{ color: 'oklch(0.65 0.22 220)', textShadow: '0 0 10px oklch(0.65 0.22 220 / 0.6)' }}>
                SIP NEXUS
              </div>
              <div className="font-mono-code text-[9px] tracking-wider mt-0.5"
                style={{ color: 'oklch(0.55 0.02 220)' }}>
                CONTROL CENTER v2.4
              </div>
            </div>
          )}
        </div>

        {/* Server status mini */}
        {!collapsed && (
          <div className="relative mx-3 my-2 px-3 py-2 rounded-sm"
            style={{ background: 'oklch(0.75 0.22 155 / 0.08)', border: '1px solid oklch(0.75 0.22 155 / 0.2)' }}>
            <div className="flex items-center gap-2">
              <span className="status-dot online animate-pulse-dot" />
              <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.75 0.22 155)' }}>
                系统运行正常
              </span>
            </div>
            <div className="font-mono-code text-[9px] mt-1" style={{ color: 'oklch(0.55 0.02 220)' }}>
              47.100.88.22 · UDP 5060 · TCP 1720
            </div>
          </div>
        )}
        {collapsed && (
          <div className="flex justify-center py-2">
            <span className="status-dot online animate-pulse-dot" />
          </div>
        )}

        {/* Nav items */}
        <nav className="relative flex-1 overflow-y-auto py-2 px-2">
          {!collapsed && (
            <div className="section-label px-2 mb-2">导航菜单</div>
          )}
          {navItemsWithDynamic.map((item) => {
            const isActive = location === item.path;
            const Icon = item.icon;
            const isAlert = item.badgeType === 'alert';
            const isLive = item.badgeType === 'live';
            return (
              <Link key={item.path} href={item.path}>
                <div
                  className="relative flex items-center gap-3 px-2 py-2.5 mb-1 rounded-sm transition-all duration-200 group"
                  style={{
                    background: isActive ? 'oklch(0.65 0.22 220 / 0.12)' : 'transparent',
                    border: isActive ? '1px solid oklch(0.65 0.22 220 / 0.3)' : '1px solid transparent',
                  }}
                >
                  {/* Active left bar */}
                  {isActive && (
                    <div className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full"
                      style={{ background: 'oklch(0.65 0.22 220)', boxShadow: '0 0 6px oklch(0.65 0.22 220)' }} />
                  )}
                  <div className="relative flex-shrink-0">
                    <Icon
                      className="w-4 h-4 transition-colors"
                      style={{
                        color: isActive ? 'oklch(0.65 0.22 220)' : isAlert && alertCount > 0 ? 'oklch(0.72 0.19 55)' : 'oklch(0.55 0.02 220)',
                        filter: isActive ? 'drop-shadow(0 0 4px oklch(0.65 0.22 220 / 0.8))' : isAlert && alertCount > 0 ? 'drop-shadow(0 0 4px oklch(0.72 0.19 55 / 0.7))' : 'none'
                      }}
                    />
                    {/* Alert dot on icon when collapsed */}
                    {collapsed && isAlert && alertCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full animate-pulse-dot"
                        style={{ background: 'oklch(0.62 0.24 25)', boxShadow: '0 0 4px oklch(0.62 0.24 25)' }} />
                    )}
                  </div>
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-xs font-medium"
                        style={{ color: isActive ? 'oklch(0.88 0.015 220)' : 'oklch(0.60 0.015 220)' }}>
                        {item.label}
                      </span>
                      {item.badge && (
                        <span className={`font-mono-code text-[9px] px-1.5 py-0.5 rounded-sm ${isLive ? 'animate-pulse-dot' : ''}`}
                          style={{
                            background: isLive ? 'oklch(0.62 0.24 25 / 0.2)' : isAlert ? 'oklch(0.72 0.19 55 / 0.2)' : 'oklch(0.65 0.22 220 / 0.15)',
                            color: isLive ? 'oklch(0.62 0.24 25)' : isAlert ? 'oklch(0.72 0.19 55)' : 'oklch(0.65 0.22 220)',
                            border: `1px solid ${isLive ? 'oklch(0.62 0.24 25 / 0.4)' : isAlert ? 'oklch(0.72 0.19 55 / 0.4)' : 'oklch(0.65 0.22 220 / 0.3)'}`,
                          }}>
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Back to home */}
        <Link href="/">
          <div className="relative flex items-center gap-2 px-4 py-2.5 transition-all hover:bg-white/5 cursor-pointer"
            style={{ borderTop: '1px solid oklch(0.65 0.22 220 / 0.1)' }}>
            <Home className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'oklch(0.50 0.02 220)' }} />
            {!collapsed && (
              <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>返回首页</span>
            )}
          </div>
        </Link>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="relative flex items-center justify-center w-full py-3 transition-all duration-200 hover:bg-white/5"
          style={{ borderTop: '1px solid oklch(0.65 0.22 220 / 0.15)' }}
        >
          {collapsed
            ? <ChevronRight className="w-4 h-4" style={{ color: 'oklch(0.55 0.02 220)' }} />
            : <ChevronLeft className="w-4 h-4" style={{ color: 'oklch(0.55 0.02 220)' }} />
          }
        </button>
      </aside>

      {/* ── Main area ── */}
      <div className="flex flex-col flex-1 overflow-hidden">

        {/* ── Top status bar ── */}
        <header className="relative flex-shrink-0 flex items-center justify-between px-4 h-12"
          style={{
            background: 'oklch(0.08 0.022 240 / 0.9)',
            borderBottom: '1px solid oklch(0.65 0.22 220 / 0.2)',
            backdropFilter: 'blur(12px)',
          }}>
          {/* Left: breadcrumb */}
          <div className="flex items-center gap-2">
            <span className="section-label">
              {navItemsWithDynamic.find(n => n.path === location)?.label ?? '控制台'}
            </span>
            <span style={{ color: 'oklch(0.65 0.22 220 / 0.4)' }}>/</span>
            <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
              SIP NEXUS CONTROL CENTER
            </span>
          </div>

          {/* Right: status indicators */}
          <div className="flex items-center gap-4">
            {/* Active calls */}
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3 h-3" style={{ color: 'oklch(0.75 0.22 155)' }} />
              <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.75 0.22 155)' }}>
                2 通话中
              </span>
            </div>
            {/* CPU */}
            <div className="flex items-center gap-1.5">
              <Cpu className="w-3 h-3" style={{ color: 'oklch(0.65 0.22 220)' }} />
              <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.65 0.22 220)' }}>
                CPU 23%
              </span>
            </div>
            {/* Alert — clickable */}
            <Link href="/dashboard/alerts">
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-sm transition-all cursor-pointer"
                style={{
                  background: alertCount > 0 ? 'oklch(0.72 0.19 55 / 0.08)' : 'transparent',
                  border: alertCount > 0 ? '1px solid oklch(0.72 0.19 55 / 0.3)' : '1px solid transparent',
                }}>
                <AlertTriangle className="w-3 h-3" style={{ color: alertCount > 0 ? 'oklch(0.72 0.19 55)' : 'oklch(0.45 0.02 220)' }} />
                <span className="font-mono-code text-[10px]" style={{ color: alertCount > 0 ? 'oklch(0.72 0.19 55)' : 'oklch(0.45 0.02 220)' }}>
                  {alertCount} 告警
                </span>
              </div>
            </Link>
            {/* Uptime */}
            <div className="flex items-center gap-1.5">
              <Clock className="w-3 h-3" style={{ color: 'oklch(0.55 0.02 220)' }} />
              <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
                {formatUptime(uptime)}
              </span>
            </div>
            {/* Clock */}
            <div className="font-orbitron text-xs font-bold"
              style={{ color: 'oklch(0.65 0.22 220)', textShadow: '0 0 8px oklch(0.65 0.22 220 / 0.5)' }}>
              {timeStr}
            </div>
            <div className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
              {dateStr}
            </div>
          </div>
        </header>

        {/* ── Page content ── */}
        <main className="flex-1 overflow-y-auto p-4">
          {children}
        </main>
      </div>
    </div>
  );
}
