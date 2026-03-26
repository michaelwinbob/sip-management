/* ============================================================
   Landing Page — SIP NEXUS 对外首页
   Design: Cyberpunk Neo-Noir · Dark Space + Neon Blue/Cyan
   Layout: Fixed top nav → Full-screen Hero → Features →
           Architecture → Stats → CTA → Footer
   Reference style: manus.im — clean, minimal nav + bold hero
   ============================================================ */
import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import {
  Phone, Video, Server, Shield, Radio, Activity,
  ChevronRight, ArrowRight, Menu, X, Zap, Globe,
  Cpu, Database, Lock, Network, Play, Star,
  CheckCircle, Monitor, Layers, Wifi,
  Eye, EyeOff, LogIn, AlertCircle, Loader2
} from "lucide-react";

// ── Asset CDN URLs ──
const HERO_BG   = "https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/landing-hero-bg_772b77a4.png";
const ARCH_IMG  = "https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/landing-arch-diagram_7c07ae44.png";
const REC_IMG   = "https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/landing-feature-recording_39e480c3.png";
const NAT_IMG   = "https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/landing-feature-nat_a1e94460.png";

// ── Neon palette ──
const C = {
  blue:   "oklch(0.65 0.22 220)",
  cyan:   "oklch(0.72 0.18 195)",
  green:  "oklch(0.75 0.22 155)",
  orange: "oklch(0.72 0.19 55)",
  purple: "oklch(0.58 0.26 290)",
  red:    "oklch(0.62 0.24 25)",
  dim:    "oklch(0.55 0.02 220)",
  dimmer: "oklch(0.40 0.02 220)",
  fg:     "oklch(0.92 0.01 220)",
  bg:     "oklch(0.07 0.025 240)",
  card:   "oklch(0.10 0.025 240)",
  border: "oklch(0.65 0.22 220 / 0.18)",
};

// ── Animated counter hook ──
function useCounter(target: number, duration = 1800, start = false) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start) return;
    let raf: number;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1);
      setVal(Math.round(p * target));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, start]);
  return val;
}

// ── Typing text effect ──
const TYPING_TEXTS = [
  "SIP 注册 · 认证 · 路由",
  "H.323 网守 · MCU 对接",
  "内外网穿透 · NAT 穿越",
  "录播服务器 · 实时监控",
];

function useTyping(texts: string[], speed = 60, pause = 1800) {
  const [display, setDisplay] = useState("");
  const [textIdx, setTextIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = texts[textIdx];
    const delay = deleting ? speed / 2 : charIdx === current.length ? pause : speed;
    const timer = setTimeout(() => {
      if (!deleting && charIdx < current.length) {
        setDisplay(current.slice(0, charIdx + 1));
        setCharIdx(c => c + 1);
      } else if (!deleting && charIdx === current.length) {
        setDeleting(true);
      } else if (deleting && charIdx > 0) {
        setDisplay(current.slice(0, charIdx - 1));
        setCharIdx(c => c - 1);
      } else {
        setDeleting(false);
        setTextIdx(i => (i + 1) % texts.length);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [charIdx, deleting, textIdx, texts, speed, pause]);

  return display;
}

// ── Features data ──
const FEATURES = [
  {
    icon: Phone,
    color: C.blue,
    title: "SIP 协议栈",
    desc: "完整 SIP/SDP 协议支持，REGISTER · INVITE · BYE · OPTIONS · NOTIFY，兼容主流软硬件终端",
    tags: ["RFC 3261", "TLS/SRTP", "WebRTC"],
  },
  {
    icon: Monitor,
    color: C.purple,
    title: "H.323 网守",
    desc: "H.323 GK 注册管理，E.164/H.323 ID 别名路由，与 SIP 双协议互联互通",
    tags: ["H.225", "H.245", "RAS"],
  },
  {
    icon: Database,
    color: C.green,
    title: "录播服务器",
    desc: "多路并发录制，H.264/H.265 编码，支持 NFS/SMB 存储挂载，录制文件实时索引",
    tags: ["H.264", "H.265", "多路并发"],
  },
  {
    icon: Globe,
    color: C.orange,
    title: "内外网穿透",
    desc: "STUN/TURN 中继，ICE 候选协商，支持 Full-cone / Symmetric NAT，跨运营商组网",
    tags: ["STUN", "TURN", "ICE"],
  },
  {
    icon: Shield,
    color: C.cyan,
    title: "安全认证",
    desc: "SIP Digest 认证，TLS 传输加密，SRTP 媒体加密，IP 白名单 + 速率限制",
    tags: ["Digest Auth", "TLS", "SRTP"],
  },
  {
    icon: Activity,
    color: C.red,
    title: "实时监控",
    desc: "呼叫链路可视化，注册状态实时推送，带宽/丢包/时延仪表盘，告警通知中心",
    tags: ["WebSocket", "告警推送", "数据驾驶舱"],
  },
];

// ── Architecture nodes ──
const ARCH_NODES = [
  { label: "SIP 软终端", color: C.blue, x: 10, y: 20 },
  { label: "H.323 硬终端", color: C.purple, x: 10, y: 60 },
  { label: "SIP NEXUS 核心", color: C.cyan, x: 42, y: 40, center: true },
  { label: "录播服务器", color: C.green, x: 74, y: 20 },
  { label: "MCU 会议桥", color: C.orange, x: 74, y: 60 },
  { label: "外网 STUN/TURN", color: C.red, x: 42, y: 5 },
];

// ── Stats ──
const STATS = [
  { label: "最大并发注册", value: 5000, suffix: "+", color: C.blue },
  { label: "最大并发呼叫", value: 500, suffix: "+", color: C.cyan },
  { label: "录制并发路数", value: 64, suffix: " 路", color: C.green },
  { label: "协议兼容性", value: 99, suffix: "%", color: C.orange },
];

// ── SIP Signaling Steps ──
const SIP_STEPS = [
  { id: 1, label: "INVITE",    from: "终端 A",    to: "SIP NEXUS",   color: "#22d3ee", desc: "发起呼叫请求" },
  { id: 2, label: "100 Trying",from: "SIP NEXUS",  to: "终端 A",     color: "#a78bfa", desc: "服务器处理中" },
  { id: 3, label: "INVITE",    from: "SIP NEXUS",  to: "终端 B",     color: "#22d3ee", desc: "转发呼叫请求" },
  { id: 4, label: "180 Ringing",from:"终端 B",    to: "SIP NEXUS",   color: "#fb923c", desc: "被叫振铃" },
  { id: 5, label: "200 OK",    from: "终端 B",    to: "SIP NEXUS",   color: "#4ade80", desc: "接受呼叫" },
  { id: 6, label: "200 OK",    from: "SIP NEXUS",  to: "终端 A",     color: "#4ade80", desc: "转发应答" },
  { id: 7, label: "ACK",       from: "终端 A",    to: "终端 B",      color: "#22d3ee", desc: "确认建立" },
  { id: 8, label: "RTP Media", from: "终端 A",    to: "终端 B",      color: "#f472b6", desc: "媒体流传输" },
  { id: 9, label: "BYE",       from: "终端 A",    to: "SIP NEXUS",   color: "#f87171", desc: "挂断呼叫" },
  { id: 10,label: "200 OK",    from: "SIP NEXUS",  to: "终端 A",     color: "#4ade80", desc: "确认挂断" },
];

function SipSignalingDemo() {
  const [activeStep, setActiveStep] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setAnimating(true);
      setTimeout(() => {
        setActiveStep(s => (s + 1) % SIP_STEPS.length);
        setAnimating(false);
      }, 300);
    }, 1200);
    return () => clearInterval(timer);
  }, [running]);

  const cols = ["终端 A", "SIP NEXUS", "录播服务器", "终端 B"];
  const colColors = [C.blue, C.cyan, C.green, C.purple];
  const colX = ["12%", "37%", "62%", "87%"];

  const getColIdx = (name: string) => {
    if (name === "终端 A") return 0;
    if (name === "SIP NEXUS") return 1;
    if (name === "录播服务器") return 2;
    return 3;
  };

  return (
    <div className="p-6 rounded-sm" style={{ background: C.card, border: `1px solid ${C.border}` }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="font-orbitron text-sm font-bold mb-1" style={{ color: C.cyan }}>SIP 信令流程演示</div>
          <div className="font-mono-code text-[10px]" style={{ color: C.dimmer }}>// RFC 3261 · 实时动画</div>
        </div>
        <button onClick={() => setRunning(r => !r)}
          className="font-mono-code text-[10px] px-3 py-1.5 rounded-sm transition-all"
          style={{ border: `1px solid ${C.border}`, color: running ? C.green : C.dim,
            background: running ? "oklch(0.75 0.22 155 / 0.08)" : "transparent" }}>
          {running ? "▶ 运行中" : "⏸ 已暂停"}
        </button>
      </div>

      {/* Column headers */}
      <div className="relative mb-4" style={{ height: "40px" }}>
        {cols.map((col, i) => (
          <div key={col} className="absolute text-center" style={{ left: colX[i], transform: "translateX(-50%)", width: "80px" }}>
            <div className="font-orbitron text-[9px] font-bold px-2 py-1 rounded-sm"
              style={{ background: `${colColors[i].replace(')', ' / 0.12)')}`, border: `1px solid ${colColors[i].replace(')', ' / 0.4)')}`, color: colColors[i] }}>
              {col}
            </div>
          </div>
        ))}
      </div>

      {/* Lifelines */}
      <div className="relative" style={{ height: `${SIP_STEPS.length * 44 + 20}px` }}>
        {cols.map((col, i) => (
          <div key={col} className="absolute top-0 bottom-0" style={{ left: colX[i], transform: "translateX(-50%)", width: "1px",
            background: `linear-gradient(to bottom, ${colColors[i].replace(')', ' / 0.5)')}, ${colColors[i].replace(')', ' / 0.1)')}` }} />
        ))}

        {/* Steps */}
        {SIP_STEPS.map((step, idx) => {
          const fromIdx = getColIdx(step.from);
          const toIdx = getColIdx(step.to);
          const y = idx * 44 + 10;
          const isActive = idx === activeStep;
          const isPast = idx < activeStep;
          const opacity = isPast ? 0.35 : isActive ? 1 : 0.15;
          const fromX = parseFloat(colX[fromIdx]);
          const toX = parseFloat(colX[toIdx]);
          const goRight = toX > fromX;

          return (
            <div key={step.id} className="absolute transition-all duration-300" style={{ top: `${y}px`, left: 0, right: 0, opacity }}>
              {/* Arrow line */}
              <div className="absolute" style={{
                left: `${Math.min(fromX, toX)}%`, width: `${Math.abs(toX - fromX)}%`,
                top: "10px", height: "1px",
                background: isActive ? `linear-gradient(${goRight ? "to right" : "to left"}, transparent, ${step.color}, ${step.color})` : step.color,
                boxShadow: isActive ? `0 0 8px ${step.color}` : "none",
                transition: "all 0.3s",
              }} />
              {/* Arrowhead */}
              <div className="absolute" style={{
                [goRight ? "right" : "left"]: `${100 - Math.max(fromX, toX)}%`,
                top: "5px",
                width: 0, height: 0,
                borderTop: "5px solid transparent",
                borderBottom: "5px solid transparent",
                [goRight ? "borderLeft" : "borderRight"]: `7px solid ${step.color}`,
              }} />
              {/* Label */}
              <div className="absolute font-orbitron text-[9px] font-bold px-1.5 py-0.5 rounded-sm"
                style={{
                  left: `${(fromX + toX) / 2}%`, transform: "translateX(-50%)",
                  top: "-14px",
                  background: isActive ? `${step.color.replace(')', '')} / 0.15)`.replace('oklch', 'oklch').replace('rgb', 'rgb') : "transparent",
                  color: step.color,
                  border: isActive ? `1px solid ${step.color}40` : "none",
                  whiteSpace: "nowrap",
                }}>
                {step.label}
              </div>
              {/* Desc */}
              {isActive && (
                <div className="absolute font-mono-code text-[9px] right-2 top-0"
                  style={{ color: C.dimmer }}>{step.desc}</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Step list */}
      <div className="mt-4 grid grid-cols-5 gap-1">
        {SIP_STEPS.map((step, idx) => (
          <div key={step.id}
            onClick={() => { setRunning(false); setActiveStep(idx); }}
            className="text-center py-1 px-0.5 rounded-sm cursor-pointer transition-all"
            style={{
              background: idx === activeStep ? `${step.color}20` : "transparent",
              border: `1px solid ${idx === activeStep ? step.color + "60" : C.border}`,
              opacity: idx < activeStep ? 0.4 : 1,
            }}>
            <div className="font-orbitron text-[7px] font-bold" style={{ color: idx === activeStep ? step.color : C.dimmer }}>
              {step.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Login Modal ──
function LoginModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");

  const { data: serverInfo } = trpc.server.info.useQuery();
  const loginMutation = trpc.auth.sipLogin.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        onSuccess();
      } else {
        setError("用户名或密码错误，请重试");
      }
    },
    onError: () => setError("登录失败，请检查网络连接"),
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password.trim()) {
      setError("请输入用户名和密码");
      return;
    }
    loginMutation.mutate({ username, password });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: "oklch(0 0 0 / 0.7)", backdropFilter: "blur(8px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>

      <div className="relative w-full max-w-md rounded-sm overflow-hidden"
        style={{ background: C.card, border: `1px solid ${C.blue}`, boxShadow: `0 0 60px oklch(0.65 0.22 220 / 0.3)` }}>

        {/* Top glow bar */}
        <div className="h-0.5 w-full" style={{ background: `linear-gradient(to right, transparent, ${C.cyan}, ${C.blue}, transparent)` }} />

        {/* Corner accents */}
        {[["top-0 left-0","border-t border-l"],["top-0 right-0","border-t border-r"],["bottom-0 left-0","border-b border-l"],["bottom-0 right-0","border-b border-r"]].map(([pos,border]) => (
          <div key={pos} className={`absolute ${pos} w-4 h-4 ${border}`} style={{ borderColor: C.cyan }} />
        ))}

        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 flex items-center justify-center rounded-sm"
                  style={{ background: "oklch(0.65 0.22 220 / 0.15)", border: `1px solid ${C.blue}` }}>
                  <Radio className="w-3 h-3" style={{ color: C.cyan }} />
                </div>
                <span className="font-orbitron text-sm font-bold" style={{ color: C.cyan }}>SIP NEXUS</span>
              </div>
              <div className="font-mono-code text-[10px]" style={{ color: C.dimmer }}>// 管理员认证入口</div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-sm transition-all"
              style={{ color: C.dim, border: `1px solid ${C.border}` }}
              onMouseEnter={e => (e.currentTarget.style.color = C.fg)}
              onMouseLeave={e => (e.currentTarget.style.color = C.dim)}>
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="font-mono-code text-[10px] block mb-1.5" style={{ color: C.dimmer }}>用户名 / 分机号</label>
              <input
                type="text" value={username} onChange={e => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-4 py-2.5 rounded-sm font-mono-code text-sm outline-none transition-all"
                style={{
                  background: "oklch(0.07 0.025 240)",
                  border: `1px solid ${C.border}`,
                  color: C.fg,
                }}
                onFocus={e => (e.currentTarget.style.borderColor = C.blue)}
                onBlur={e => (e.currentTarget.style.borderColor = C.border)}
              />
            </div>
            <div>
              <label className="font-mono-code text-[10px] block mb-1.5" style={{ color: C.dimmer }}>密码</label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 pr-10 rounded-sm font-mono-code text-sm outline-none transition-all"
                  style={{
                    background: "oklch(0.07 0.025 240)",
                    border: `1px solid ${C.border}`,
                    color: C.fg,
                  }}
                  onFocus={e => (e.currentTarget.style.borderColor = C.blue)}
                  onBlur={e => (e.currentTarget.style.borderColor = C.border)}
                />
                <button type="button" onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: C.dim }}>
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-sm"
                style={{ background: "oklch(0.62 0.24 25 / 0.1)", border: "1px solid oklch(0.62 0.24 25 / 0.4)" }}>
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: C.red }} />
                <span className="font-mono-code text-[10px]" style={{ color: C.red }}>{error}</span>
              </div>
            )}

            <button type="submit" disabled={loginMutation.isPending}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-sm font-orbitron text-sm font-bold transition-all"
              style={{
                background: loginMutation.isPending ? "oklch(0.65 0.22 220 / 0.1)" : "linear-gradient(135deg, oklch(0.65 0.22 220 / 0.2), oklch(0.72 0.18 195 / 0.15))",
                border: `1px solid ${C.blue}`,
                color: loginMutation.isPending ? C.dim : C.cyan,
                boxShadow: loginMutation.isPending ? "none" : `0 0 20px oklch(0.65 0.22 220 / 0.2)`,
                cursor: loginMutation.isPending ? "not-allowed" : "pointer",
              }}>
              {loginMutation.isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> 验证中...</>
              ) : (
                <><LogIn className="w-4 h-4" /> 进入后台管理控制台</>
              )}
            </button>
          </form>

          {/* Server info */}
          <div className="mt-6 p-4 rounded-sm" style={{ background: "oklch(0.07 0.025 240)", border: `1px solid ${C.border}` }}>
            <div className="font-mono-code text-[9px] mb-3" style={{ color: C.dimmer }}>// 服务器连接信息</div>
            <div className="space-y-2">
              {[
                { label: "SIP 呼叫地址", value: serverInfo?.sipAddress ?? "sip:server@...:5060", color: C.blue },
                { label: "H.323 呼叫地址", value: serverInfo?.h323Address ?? "h323:...:1720", color: C.purple },
                { label: "STUN 服务器", value: serverInfo?.stunServer ?? "...:3478", color: C.orange },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>{item.label}</span>
                  <span className="font-mono-code text-[9px] font-bold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recording status float */}
          <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-sm"
            style={{ background: "oklch(0.75 0.22 155 / 0.06)", border: "1px solid oklch(0.75 0.22 155 / 0.2)" }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.green }} />
            <span className="font-mono-code text-[9px]" style={{ color: C.green }}>录播服务器在线</span>
            <span className="font-mono-code text-[9px] ml-auto" style={{ color: C.dimmer }}>
              {serverInfo ? `${serverInfo.recordingIp}:${serverInfo.recordingPort}` : "连接中..."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ──
export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const statsRef = useRef<HTMLDivElement>(null);
  const typingText = useTyping(TYPING_TEXTS);
  const [, navigate] = useLocation();
  const { data: serverInfo } = trpc.server.info.useQuery();

  const handleLoginSuccess = () => {
    setShowLogin(false);
    navigate("/dashboard");
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStatsVisible(true); },
      { threshold: 0.3 }
    );
    if (statsRef.current) obs.observe(statsRef.current);
    return () => obs.disconnect();
  }, []);

  const c0 = useCounter(STATS[0].value, 1600, statsVisible);
  const c1 = useCounter(STATS[1].value, 1600, statsVisible);
  const c2 = useCounter(STATS[2].value, 1400, statsVisible);
  const c3 = useCounter(STATS[3].value, 1200, statsVisible);
  const counters = [c0, c1, c2, c3];

  const NAV_LINKS = [
    { label: "功能特性", href: "#features" },
    { label: "信令演示", href: "#demo" },
    { label: "系统架构", href: "#architecture" },
    { label: "技术规格", href: "#stats" },
  ];

  return (
    <div style={{ background: C.bg, color: C.fg, fontFamily: "'JetBrains Mono', monospace", minHeight: "100vh", overflowX: "hidden" }}>

      {/* ══════════════════════════════════════════
          TOP NAVIGATION — fixed, glassmorphism
      ══════════════════════════════════════════ */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          background: scrolled ? "oklch(0.07 0.025 240 / 0.92)" : "transparent",
          backdropFilter: scrolled ? "blur(16px)" : "none",
          borderBottom: scrolled ? `1px solid ${C.border}` : "1px solid transparent",
        }}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative w-8 h-8 flex items-center justify-center rounded-sm"
              style={{ background: "oklch(0.65 0.22 220 / 0.15)", border: `1px solid ${C.blue}` }}>
              <Radio className="w-4 h-4" style={{ color: C.cyan }} />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full animate-pulse"
                style={{ background: C.green }} />
            </div>
            <div>
              <span className="font-orbitron text-sm font-bold tracking-wider" style={{ color: C.cyan }}>SIP</span>
              <span className="font-orbitron text-sm font-bold tracking-wider ml-1" style={{ color: C.fg }}>NEXUS</span>
            </div>
          </div>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(link => (
              <a key={link.label} href={link.href}
                className="font-mono-code text-xs transition-colors hover:opacity-100"
                style={{ color: C.dim, textDecoration: "none" }}
                onMouseEnter={e => (e.currentTarget.style.color = C.cyan)}
                onMouseLeave={e => (e.currentTarget.style.color = C.dim)}>
                {link.label}
              </a>
            ))}
          </div>

          {/* CTA buttons */}
          <div className="hidden md:flex items-center gap-3">
            <a href="#docs"
              className="font-mono-code text-xs px-4 py-2 rounded-sm transition-all"
              style={{ color: C.dim, border: `1px solid ${C.border}`, textDecoration: "none" }}
              onMouseEnter={e => { e.currentTarget.style.color = C.fg; e.currentTarget.style.borderColor = C.blue; }}
              onMouseLeave={e => { e.currentTarget.style.color = C.dim; e.currentTarget.style.borderColor = C.border; }}>
              文档
            </a>
            <button onClick={() => navigate("/")}
              className="font-orbitron text-xs font-bold px-5 py-2 rounded-sm flex items-center gap-2 cursor-pointer transition-all"
              style={{ background: "oklch(0.65 0.22 220 / 0.15)", border: `1px solid ${C.blue}`, color: C.cyan, boxShadow: `0 0 16px oklch(0.65 0.22 220 / 0.2)` }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "oklch(0.65 0.22 220 / 0.25)"; (e.currentTarget as HTMLElement).style.boxShadow = `0 0 24px oklch(0.65 0.22 220 / 0.4)`; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "oklch(0.65 0.22 220 / 0.15)"; (e.currentTarget as HTMLElement).style.boxShadow = `0 0 16px oklch(0.65 0.22 220 / 0.2)`; }}>
              进入后台 <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {/* Mobile menu toggle */}
          <button className="md:hidden p-2" style={{ color: C.dim }} onClick={() => setMenuOpen(v => !v)}>
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

          {/* Mobile menu */}
          {menuOpen && (
            <div className="md:hidden px-6 pb-4 space-y-3"
              style={{ background: "oklch(0.07 0.025 240 / 0.98)", borderBottom: `1px solid ${C.border}` }}>
              {NAV_LINKS.map(link => (
                <a key={link.label} href={link.href}
                  className="block font-mono-code text-xs py-2"
                  style={{ color: C.dim, textDecoration: "none" }}
                  onClick={() => setMenuOpen(false)}>
                  {link.label}
                </a>
              ))}
              <button onClick={() => { navigate("/"); setMenuOpen(false); }}
                className="block w-full font-orbitron text-xs font-bold px-4 py-2.5 rounded-sm text-center cursor-pointer mt-2"
                style={{ background: "oklch(0.65 0.22 220 / 0.15)", border: `1px solid ${C.blue}`, color: C.cyan }}>
                进入后台管理 →
              </button>
            </div>
          )}
      </nav>

      {/* ══════════════════════════════════════════
          HERO SECTION — full screen
      ══════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
        {/* Background image */}
        <div className="absolute inset-0 z-0">
          <img src={HERO_BG} alt="" className="w-full h-full object-cover"
            style={{ opacity: 0.55 }} />
          {/* Gradient overlay */}
          <div className="absolute inset-0"
            style={{ background: "linear-gradient(to bottom, oklch(0.07 0.025 240 / 0.3) 0%, oklch(0.07 0.025 240 / 0.1) 40%, oklch(0.07 0.025 240 / 0.7) 80%, oklch(0.07 0.025 240) 100%)" }} />
          {/* Scanlines */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, oklch(0 0 0 / 0.04) 2px, oklch(0 0 0 / 0.04) 4px)", zIndex: 1 }} />
        </div>

        {/* Grid lines */}
        <div className="absolute inset-0 z-0 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(oklch(0.65 0.22 220 / 0.04) 1px, transparent 1px), linear-gradient(90deg, oklch(0.65 0.22 220 / 0.04) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }} />

        {/* Content */}
        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto pt-24">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8"
            style={{ background: "oklch(0.65 0.22 220 / 0.1)", border: `1px solid oklch(0.65 0.22 220 / 0.3)` }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.green }} />
            <span className="font-mono-code text-[11px]" style={{ color: C.cyan }}>
              SIP + H.323 + 录播 一体化解决方案
            </span>
          </div>

          {/* Main headline */}
          <h1 className="font-orbitron font-black mb-6 leading-tight"
            style={{ fontSize: "clamp(2.2rem, 6vw, 4.5rem)", color: C.fg, textShadow: `0 0 40px oklch(0.65 0.22 220 / 0.4)` }}>
            下一代
            <span style={{ color: C.cyan, textShadow: `0 0 30px ${C.cyan}` }}> SIP </span>
            通信
            <br />
            <span style={{ color: C.blue }}>管理平台</span>
          </h1>

          {/* Typing subtitle */}
          <div className="h-8 flex items-center justify-center mb-8">
            <span className="font-mono-code text-base md:text-lg" style={{ color: C.dim }}>
              {typingText}
              <span className="inline-block w-0.5 h-5 ml-0.5 animate-pulse align-middle" style={{ background: C.cyan }} />
            </span>
          </div>

          {/* Description */}
          <p className="font-mono-code text-sm md:text-base max-w-2xl mx-auto mb-10 leading-relaxed"
            style={{ color: "oklch(0.60 0.015 220)" }}>
            集 SIP 服务器、H.323 网守、录播管理、内外网穿透于一体的企业级视频会议基础设施平台。
            实时数据驾驶舱，全链路可视化监控，赛博朋克风格管理界面。
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button onClick={() => navigate("/")}
              className="group font-orbitron text-sm font-bold px-8 py-3.5 rounded-sm flex items-center gap-3 cursor-pointer transition-all"
              style={{
                background: "linear-gradient(135deg, oklch(0.65 0.22 220 / 0.2), oklch(0.72 0.18 195 / 0.15))",
                border: `1px solid ${C.blue}`,
                color: C.cyan,
                boxShadow: `0 0 30px oklch(0.65 0.22 220 / 0.25), inset 0 0 20px oklch(0.65 0.22 220 / 0.05)`,
              }}>
              <Zap className="w-4 h-4" style={{ color: C.cyan }} />
              进入后台管理
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
            <a href="#features"
              className="font-mono-code text-sm px-8 py-3.5 rounded-sm flex items-center gap-2 transition-all"
              style={{ color: C.dim, border: `1px solid ${C.border}`, textDecoration: "none" }}
              onMouseEnter={e => { e.currentTarget.style.color = C.fg; e.currentTarget.style.borderColor = C.blue; }}
              onMouseLeave={e => { e.currentTarget.style.color = C.dim; e.currentTarget.style.borderColor = C.border; }}>
              <Play className="w-3.5 h-3.5" /> 了解功能
            </a>
          </div>

          {/* Live status bar */}
          <div className="inline-flex items-center gap-6 px-6 py-3 rounded-sm flex-wrap justify-center"
            style={{ background: "oklch(0.10 0.025 240 / 0.8)", border: `1px solid ${C.border}`, backdropFilter: "blur(8px)" }}>
            {[
              { label: "SIP 服务", status: "运行中", color: C.green },
              { label: "H.323 GK", status: "已注册", color: C.green },
              { label: "录播引擎", status: "就绪", color: C.cyan },
              { label: "NAT 穿透", status: "活跃", color: C.orange },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: s.color }} />
                <span className="font-mono-code text-[10px]" style={{ color: C.dimmer }}>{s.label}</span>
                <span className="font-mono-code text-[10px]" style={{ color: s.color }}>{s.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
          <span className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>SCROLL</span>
          <div className="w-px h-8" style={{ background: `linear-gradient(to bottom, ${C.blue}, transparent)` }} />
        </div>
      </section>

      {/* Login Modal */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onSuccess={handleLoginSuccess} />}

      {/* ══════════════════════════════════════════
          FEATURES SECTION
      ══════════════════════════════════════════ */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Section header */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="h-px w-12" style={{ background: C.blue }} />
              <span className="font-mono-code text-[11px]" style={{ color: C.blue }}>CORE FEATURES</span>
              <div className="h-px w-12" style={{ background: C.blue }} />
            </div>
            <h2 className="font-orbitron text-3xl md:text-4xl font-bold mb-4"
              style={{ color: C.fg }}>
              全栈通信基础设施
            </h2>
            <p className="font-mono-code text-sm max-w-xl mx-auto" style={{ color: C.dim }}>
              从协议注册到媒体录制，从内网终端到外网穿透，一套平台覆盖企业视频会议全链路
            </p>
          </div>

          {/* Feature grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={f.title}
                  className="group relative p-6 rounded-sm transition-all duration-300 cursor-default"
                  style={{
                    background: C.card,
                    border: `1px solid ${C.border}`,
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.border = `1px solid ${f.color.replace(')', ' / 0.5)')}`;
                    el.style.boxShadow = `0 0 24px ${f.color.replace(')', ' / 0.12)')}`;
                    el.style.transform = "translateY(-2px)";
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.border = `1px solid ${C.border}`;
                    el.style.boxShadow = "none";
                    el.style.transform = "translateY(0)";
                  }}>
                  {/* Corner accent */}
                  <div className="absolute top-0 right-0 w-8 h-8 overflow-hidden">
                    <div className="absolute top-0 right-0 w-px h-4" style={{ background: f.color }} />
                    <div className="absolute top-0 right-0 h-px w-4" style={{ background: f.color }} />
                  </div>

                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 flex items-center justify-center rounded-sm flex-shrink-0"
                      style={{ background: `${f.color.replace(')', ' / 0.1)')}`, border: `1px solid ${f.color.replace(')', ' / 0.35)')}` }}>
                      <Icon className="w-5 h-5" style={{ color: f.color }} />
                    </div>
                    <div>
                      <h3 className="font-orbitron text-sm font-bold mb-1" style={{ color: C.fg }}>{f.title}</h3>
                    </div>
                  </div>

                  <p className="font-mono-code text-[11px] leading-relaxed mb-4" style={{ color: C.dim }}>
                    {f.desc}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {f.tags.map(tag => (
                      <span key={tag} className="font-mono-code text-[9px] px-2 py-0.5 rounded-sm"
                        style={{ background: `${f.color.replace(')', ' / 0.08)')}`, border: `1px solid ${f.color.replace(')', ' / 0.25)')}`, color: f.color }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          RECORDING FEATURE HIGHLIGHT
      ══════════════════════════════════════════ */}
      <section className="py-16 px-6" style={{ background: "oklch(0.09 0.025 240 / 0.5)" }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Image */}
            <div className="relative rounded-sm overflow-hidden"
              style={{ border: `1px solid oklch(0.75 0.22 155 / 0.3)`, boxShadow: `0 0 40px oklch(0.75 0.22 155 / 0.1)` }}>
              <img src={REC_IMG} alt="录播服务器" className="w-full h-auto" />
              <div className="absolute inset-0 pointer-events-none"
                style={{ background: "linear-gradient(to right, transparent 60%, oklch(0.09 0.025 240 / 0.4))" }} />
              {/* Live badge */}
              <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-sm"
                style={{ background: "oklch(0.62 0.24 25 / 0.9)", border: "1px solid oklch(0.62 0.24 25 / 0.6)" }}>
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#fff" }} />
                <span className="font-orbitron text-[10px] font-bold text-white">REC LIVE</span>
              </div>
            </div>

            {/* Text */}
            <div>
              <div className="inline-flex items-center gap-2 mb-4">
                <div className="h-px w-8" style={{ background: C.green }} />
                <span className="font-mono-code text-[11px]" style={{ color: C.green }}>RECORDING ENGINE</span>
              </div>
              <h2 className="font-orbitron text-2xl md:text-3xl font-bold mb-6" style={{ color: C.fg }}>
                企业级<span style={{ color: C.green }}> 录播引擎</span>
              </h2>
              <div className="space-y-4 mb-8">
                {[
                  { icon: Video, text: "支持 H.264 / H.265 / VP8 多编码格式，自适应码率" },
                  { icon: Layers, text: "多路并发录制，最高 64 路同时录制不掉帧" },
                  { icon: Database, text: "NFS / SMB / 本地存储挂载，自动文件索引与元数据提取" },
                  { icon: Cpu, text: "硬件加速转码，支持 Intel QSV / NVIDIA NVENC" },
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <div key={item.text} className="flex items-start gap-3">
                      <div className="w-6 h-6 flex items-center justify-center rounded-sm flex-shrink-0 mt-0.5"
                        style={{ background: "oklch(0.75 0.22 155 / 0.1)", border: "1px solid oklch(0.75 0.22 155 / 0.3)" }}>
                        <Icon className="w-3 h-3" style={{ color: C.green }} />
                      </div>
                      <span className="font-mono-code text-xs leading-relaxed" style={{ color: C.dim }}>{item.text}</span>
                    </div>
                  );
                })}
              </div>
              <Link href="/dashboard">
                <span className="inline-flex items-center gap-2 font-orbitron text-xs font-bold px-6 py-2.5 rounded-sm cursor-pointer transition-all"
                  style={{ background: "oklch(0.75 0.22 155 / 0.12)", border: `1px solid ${C.green}`, color: C.green }}>
                  查看录播管理 <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          NAT TRAVERSAL HIGHLIGHT
      ══════════════════════════════════════════ */}
      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Text */}
            <div>
              <div className="inline-flex items-center gap-2 mb-4">
                <div className="h-px w-8" style={{ background: C.orange }} />
                <span className="font-mono-code text-[11px]" style={{ color: C.orange }}>NAT TRAVERSAL</span>
              </div>
              <h2 className="font-orbitron text-2xl md:text-3xl font-bold mb-6" style={{ color: C.fg }}>
                内外网<span style={{ color: C.orange }}> 无缝穿透</span>
              </h2>
              <div className="space-y-4 mb-8">
                {[
                  { icon: Globe, text: "STUN/TURN 中继服务器，支持 Full-cone 和 Symmetric NAT 穿越" },
                  { icon: Network, text: "ICE 候选协商，自动选择最优媒体路径，降低延迟" },
                  { icon: Shield, text: "DTLS-SRTP 加密媒体流，端到端安全传输" },
                  { icon: Wifi, text: "跨运营商、跨地域组网，支持 IPv4/IPv6 双栈" },
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <div key={item.text} className="flex items-start gap-3">
                      <div className="w-6 h-6 flex items-center justify-center rounded-sm flex-shrink-0 mt-0.5"
                        style={{ background: "oklch(0.72 0.19 55 / 0.1)", border: "1px solid oklch(0.72 0.19 55 / 0.3)" }}>
                        <Icon className="w-3 h-3" style={{ color: C.orange }} />
                      </div>
                      <span className="font-mono-code text-xs leading-relaxed" style={{ color: C.dim }}>{item.text}</span>
                    </div>
                  );
                })}
              </div>
              <Link href="/dashboard">
                <span className="inline-flex items-center gap-2 font-orbitron text-xs font-bold px-6 py-2.5 rounded-sm cursor-pointer transition-all"
                  style={{ background: "oklch(0.72 0.19 55 / 0.12)", border: `1px solid ${C.orange}`, color: C.orange }}>
                  查看网络穿透配置 <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </div>

            {/* Image */}
            <div className="relative rounded-sm overflow-hidden"
              style={{ border: `1px solid oklch(0.72 0.19 55 / 0.3)`, boxShadow: `0 0 40px oklch(0.72 0.19 55 / 0.1)` }}>
              <img src={NAT_IMG} alt="NAT 穿透" className="w-full h-auto" />
              <div className="absolute inset-0 pointer-events-none"
                style={{ background: "linear-gradient(to left, transparent 60%, oklch(0.07 0.025 240 / 0.4))" }} />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          SIP SIGNALING DEMO SECTION
      ══════════════════════════════════════════ */}
      <section id="demo" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="h-px w-12" style={{ background: C.cyan }} />
              <span className="font-mono-code text-[11px]" style={{ color: C.cyan }}>LIVE SIGNALING DEMO</span>
              <div className="h-px w-12" style={{ background: C.cyan }} />
            </div>
            <h2 className="font-orbitron text-3xl md:text-4xl font-bold mb-4" style={{ color: C.fg }}>
              SIP 信令<span style={{ color: C.cyan }}> 流程演示</span>
            </h2>
            <p className="font-mono-code text-sm max-w-xl mx-auto" style={{ color: C.dim }}>
              基于 RFC 3261 标准的完整 SIP 呼叫建立流程，实时动画展示每个信令步骤
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <SipSignalingDemo />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          ARCHITECTURE SECTION
      ══════════════════════════════════════════ */}
      <section id="architecture" className="py-24 px-6" style={{ background: "oklch(0.09 0.025 240 / 0.5)" }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="h-px w-12" style={{ background: C.purple }} />
              <span className="font-mono-code text-[11px]" style={{ color: C.purple }}>SYSTEM ARCHITECTURE</span>
              <div className="h-px w-12" style={{ background: C.purple }} />
            </div>
            <h2 className="font-orbitron text-3xl md:text-4xl font-bold mb-4" style={{ color: C.fg }}>
              系统架构总览
            </h2>
            <p className="font-mono-code text-sm max-w-xl mx-auto" style={{ color: C.dim }}>
              SIP NEXUS 作为核心枢纽，连接所有协议终端、录播服务器、MCU 会议桥与外网穿透节点
            </p>
          </div>

          {/* Architecture image */}
          <div className="relative rounded-sm overflow-hidden mx-auto max-w-4xl"
            style={{ border: `1px solid oklch(0.58 0.26 290 / 0.3)`, boxShadow: `0 0 60px oklch(0.58 0.26 290 / 0.1)` }}>
            <img src={ARCH_IMG} alt="系统架构图" className="w-full h-auto" />
            {/* Corner decorations */}
            {[["top-0 left-0", "border-t border-l"], ["top-0 right-0", "border-t border-r"], ["bottom-0 left-0", "border-b border-l"], ["bottom-0 right-0", "border-b border-r"]].map(([pos, border]) => (
              <div key={pos} className={`absolute ${pos} w-6 h-6 ${border}`}
                style={{ borderColor: C.purple }} />
            ))}
          </div>

          {/* Architecture legend */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-8">
            {[
              { label: "SIP NEXUS 核心", color: C.cyan },
              { label: "录播服务器", color: C.green },
              { label: "H.323 网守", color: C.purple },
              { label: "内网终端", color: C.blue },
              { label: "MCU 会议桥", color: "#e879f9" },
              { label: "外网 STUN/TURN", color: C.orange },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2 px-3 py-2 rounded-sm"
                style={{ background: C.card, border: `1px solid ${C.border}` }}>
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.color, boxShadow: `0 0 6px ${item.color}` }} />
                <span className="font-mono-code text-[9px]" style={{ color: C.dim }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          STATS SECTION
      ══════════════════════════════════════════ */}
      <section id="stats" className="py-24 px-6" ref={statsRef}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="h-px w-12" style={{ background: C.cyan }} />
              <span className="font-mono-code text-[11px]" style={{ color: C.cyan }}>PERFORMANCE SPECS</span>
              <div className="h-px w-12" style={{ background: C.cyan }} />
            </div>
            <h2 className="font-orbitron text-3xl md:text-4xl font-bold" style={{ color: C.fg }}>
              技术规格
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {STATS.map((s, i) => (
              <div key={s.label} className="relative p-6 rounded-sm text-center"
                style={{ background: C.card, border: `1px solid ${C.border}` }}>
                {/* Glow top border */}
                <div className="absolute top-0 left-1/4 right-1/4 h-px"
                  style={{ background: `linear-gradient(to right, transparent, ${s.color}, transparent)` }} />
                <div className="font-orbitron text-4xl font-black mb-2"
                  style={{ color: s.color, textShadow: `0 0 20px ${s.color}` }}>
                  {counters[i]}{s.suffix}
                </div>
                <div className="font-mono-code text-[11px]" style={{ color: C.dim }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Tech stack row */}
          <div className="mt-12 p-6 rounded-sm"
            style={{ background: C.card, border: `1px solid ${C.border}` }}>
            <div className="font-mono-code text-[10px] mb-4" style={{ color: C.dimmer }}>// 技术栈</div>
            <div className="flex flex-wrap gap-3">
              {["Kamailio / OpenSIPS", "FreeSWITCH", "OpenH323 / OPAL", "coturn STUN/TURN", "FFmpeg 录制引擎", "WebRTC Gateway", "Redis 状态缓存", "PostgreSQL 账号库", "Prometheus 监控", "Grafana 可视化"].map(tech => (
                <span key={tech} className="font-mono-code text-[10px] px-3 py-1.5 rounded-sm"
                  style={{ background: "oklch(0.65 0.22 220 / 0.06)", border: `1px solid ${C.border}`, color: C.dim }}>
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          PROTOCOL COMPATIBILITY
      ══════════════════════════════════════════ */}
      <section className="py-16 px-6" style={{ background: "oklch(0.09 0.025 240 / 0.5)" }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="font-orbitron text-2xl font-bold mb-2" style={{ color: C.fg }}>协议兼容性</h2>
            <p className="font-mono-code text-xs" style={{ color: C.dim }}>广泛兼容主流软硬件终端品牌</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { category: "SIP 终端", items: ["Cisco IP Phone", "Polycom VVX", "Yealink T 系列", "Grandstream GXP", "Zoiper / Linphone", "MicroSIP / Bria"] },
              { category: "H.323 终端", items: ["Polycom HDX/RMX", "Cisco TelePresence", "Lifesize Icon", "TANDBERG 系列", "Sony PCS 系列", "Huawei TE 系列"] },
              { category: "录播对接", items: ["RTSP 拉流录制", "SIP 信令触发", "H.323 呼叫录制", "WebRTC 录制", "RTMP 推流", "HLS 点播输出"] },
              { category: "网络环境", items: ["企业内网 LAN", "运营商专线", "公网 Internet", "4G/5G 移动网络", "SD-WAN 组网", "VPN 隧道穿越"] },
            ].map(group => (
              <div key={group.category} className="p-4 rounded-sm"
                style={{ background: C.card, border: `1px solid ${C.border}` }}>
                <div className="font-orbitron text-[11px] font-bold mb-3" style={{ color: C.cyan }}>{group.category}</div>
                <div className="space-y-1.5">
                  {group.items.map(item => (
                    <div key={item} className="flex items-center gap-2">
                      <CheckCircle className="w-3 h-3 flex-shrink-0" style={{ color: C.green }} />
                      <span className="font-mono-code text-[10px]" style={{ color: C.dim }}>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          CTA SECTION
      ══════════════════════════════════════════ */}
      <section className="py-24 px-6 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse 80% 50% at 50% 50%, oklch(0.65 0.22 220 / 0.06) 0%, transparent 70%)" }} />

        <div className="max-w-3xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full"
            style={{ background: "oklch(0.65 0.22 220 / 0.08)", border: `1px solid ${C.border}` }}>
            <Star className="w-3.5 h-3.5" style={{ color: C.orange }} />
            <span className="font-mono-code text-[11px]" style={{ color: C.dim }}>企业级 · 高可用 · 全功能</span>
          </div>

          <h2 className="font-orbitron text-3xl md:text-4xl font-black mb-6"
            style={{ color: C.fg, textShadow: `0 0 30px oklch(0.65 0.22 220 / 0.3)` }}>
            立即接入<span style={{ color: C.cyan }}> SIP NEXUS</span>
          </h2>

          <p className="font-mono-code text-sm mb-10 leading-relaxed" style={{ color: C.dim }}>
            进入后台管理控制台，配置您的 SIP 服务器、H.323 网守、录播引擎和网络穿透规则，
            实时监控全链路通信状态。
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => navigate("/")}
              className="group font-orbitron text-sm font-bold px-10 py-4 rounded-sm flex items-center gap-3 cursor-pointer transition-all"
              style={{
                background: "linear-gradient(135deg, oklch(0.65 0.22 220 / 0.2), oklch(0.72 0.18 195 / 0.15))",
                border: `1px solid ${C.blue}`,
                color: C.cyan,
                boxShadow: `0 0 40px oklch(0.65 0.22 220 / 0.3), inset 0 0 20px oklch(0.65 0.22 220 / 0.05)`,
              }}>
              <Zap className="w-4 h-4" />
              进入后台管理控制台
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* Server info bar */}
          <div className="mt-12 p-4 rounded-sm"
            style={{ background: "oklch(0.10 0.025 240 / 0.8)", border: `1px solid ${C.border}` }}>
            <div className="font-mono-code text-[9px] mb-2" style={{ color: C.dimmer }}>// 服务器连接信息</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: "SIP 呼叫地址", value: serverInfo?.sipAddress ?? "sip:server@...:5060", color: C.blue },
                { label: "H.323 呼叫地址", value: serverInfo?.h323Address ?? "h323:...:1720", color: C.purple },
                { label: "录播服务 IP", value: serverInfo ? `${serverInfo.recordingIp}:${serverInfo.recordingPort}` : "...:8080", color: C.green },
              ].map(item => (
                <div key={item.label} className="text-left">
                  <div className="font-mono-code text-[9px] mb-1" style={{ color: C.dimmer }}>{item.label}</div>
                  <div className="font-mono-code text-[10px] font-bold" style={{ color: item.color }}>{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════ */}
      <footer className="py-10 px-6" style={{ borderTop: `1px solid ${C.border}` }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 flex items-center justify-center rounded-sm"
                style={{ background: "oklch(0.65 0.22 220 / 0.12)", border: `1px solid ${C.blue}` }}>
                <Radio className="w-3.5 h-3.5" style={{ color: C.cyan }} />
              </div>
              <span className="font-orbitron text-sm font-bold" style={{ color: C.dim }}>
                SIP <span style={{ color: C.cyan }}>NEXUS</span>
              </span>
            </div>

            {/* Links */}
            <div className="flex items-center gap-6">
              {["功能特性", "系统架构", "技术规格", "文档"].map(link => (
                <a key={link} href="#" className="font-mono-code text-[10px] transition-colors"
                  style={{ color: C.dimmer, textDecoration: "none" }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.dim)}
                  onMouseLeave={e => (e.currentTarget.style.color = C.dimmer)}>
                  {link}
                </a>
              ))}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.green }} />
              <span className="font-mono-code text-[10px]" style={{ color: C.dimmer }}>
                所有服务运行正常
              </span>
            </div>
          </div>

          <div className="mt-6 pt-6 flex flex-col md:flex-row items-center justify-between gap-3"
            style={{ borderTop: `1px solid ${C.border}` }}>
            <span className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>
              © 2026 SIP NEXUS — 企业级视频会议通信基础设施平台
            </span>
            <span className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>
              v2.4.1 · BUILD 20260324 · CYBERPUNK EDITION
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
