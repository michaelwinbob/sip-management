/* ============================================================
   LoginPage.tsx
   正式登录首页 — 全屏背景 + 居中登录卡片
   ============================================================ */
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import {
  Radio, Eye, EyeOff, LogIn, AlertCircle, Loader2,
  Wifi, Server, Video, Shield,
} from "lucide-react";

// ── 赛博朋克色彩系统 ──
const C = {
  bg:      "oklch(0.07 0.025 240)",
  card:    "oklch(0.10 0.030 240 / 0.92)",
  border:  "oklch(0.22 0.04 240)",
  fg:      "oklch(0.92 0.015 220)",
  dim:     "oklch(0.55 0.025 220)",
  dimmer:  "oklch(0.38 0.020 220)",
  cyan:    "oklch(0.78 0.18 195)",
  blue:    "oklch(0.65 0.22 220)",
  green:   "oklch(0.75 0.22 155)",
  purple:  "oklch(0.58 0.26 290)",
  orange:  "oklch(0.72 0.19 55)",
  red:     "oklch(0.62 0.24 25)",
};

// Hero background — reuse from Landing page
const HERO_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663453826355/XZTz85CMy79KM48xzCoYky/landing-hero-bg_772b77a4.png";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [, navigate] = useLocation();

  const { data: serverInfo } = trpc.server.info.useQuery();

  const loginMutation = trpc.auth.sipLogin.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        navigate("/dashboard");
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

  // Scanline animation tick
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(v => v + 1), 3000);
    return () => clearInterval(t);
  }, []);

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden"
      style={{ background: C.bg, fontFamily: "'JetBrains Mono', monospace" }}
    >
      {/* ── Full-screen background ── */}
      <div className="absolute inset-0 z-0">
        <img
          src={HERO_BG}
          alt=""
          className="w-full h-full object-cover"
          style={{ opacity: 0.45 }}
        />
        {/* Dark gradient overlay */}
        <div className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, oklch(0.05 0.03 240 / 0.85) 0%, oklch(0.07 0.025 240 / 0.70) 50%, oklch(0.05 0.03 260 / 0.85) 100%)" }} />
        {/* Scanline overlay */}
        <div className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, oklch(0 0 0 / 0.04) 2px, oklch(0 0 0 / 0.04) 4px)",
            animation: "none",
          }} />
        {/* Corner grid lines */}
        <div className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(oklch(0.65 0.22 220 / 0.04) 1px, transparent 1px), linear-gradient(90deg, oklch(0.65 0.22 220 / 0.04) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }} />
      </div>

      {/* ── Top-left brand mark ── */}
      <div className="absolute top-6 left-8 z-10 flex items-center gap-3">
        <div className="w-8 h-8 flex items-center justify-center rounded-sm"
          style={{ background: "oklch(0.65 0.22 220 / 0.15)", border: `1px solid ${C.blue}`, boxShadow: `0 0 16px oklch(0.65 0.22 220 / 0.25)` }}>
          <Radio className="w-4 h-4" style={{ color: C.cyan }} />
        </div>
        <div>
          <div className="font-orbitron text-sm font-black tracking-widest" style={{ color: C.cyan, textShadow: `0 0 20px ${C.cyan}` }}>
            SIP <span style={{ color: C.fg }}>NEXUS</span>
          </div>
          <div className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>ENTERPRISE COMMUNICATION PLATFORM</div>
        </div>
      </div>

      {/* ── Top-right version badge ── */}
      <div className="absolute top-6 right-8 z-10">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-sm"
          style={{ background: "oklch(0.10 0.025 240 / 0.8)", border: `1px solid ${C.border}`, backdropFilter: "blur(8px)" }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.green }} />
          <span className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>v2.4.1 · ONLINE</span>
        </div>
      </div>

      {/* ── Center login card ── */}
      <div className="relative z-10 w-full max-w-sm mx-4">
        {/* Glow behind card */}
        <div className="absolute -inset-8 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(ellipse, oklch(0.65 0.22 220 / 0.12) 0%, transparent 70%)" }} />

        <div className="relative rounded-sm overflow-hidden"
          style={{
            background: C.card,
            border: `1px solid ${C.blue}`,
            boxShadow: `0 0 60px oklch(0.65 0.22 220 / 0.2), 0 0 120px oklch(0.65 0.22 220 / 0.08)`,
            backdropFilter: "blur(20px)",
          }}>

          {/* Top glow bar */}
          <div className="h-0.5 w-full"
            style={{ background: `linear-gradient(to right, transparent, ${C.cyan}, ${C.blue}, transparent)` }} />

          {/* Corner accents */}
          {[["top-0 left-0","border-t border-l"],["top-0 right-0","border-t border-r"],["bottom-0 left-0","border-b border-l"],["bottom-0 right-0","border-b border-r"]].map(([pos, border]) => (
            <div key={pos} className={`absolute ${pos} w-5 h-5 ${border}`} style={{ borderColor: C.cyan }} />
          ))}

          <div className="p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-sm mb-4"
                style={{ background: "oklch(0.65 0.22 220 / 0.12)", border: `1px solid ${C.blue}`, boxShadow: `0 0 24px oklch(0.65 0.22 220 / 0.2)` }}>
                <Shield className="w-7 h-7" style={{ color: C.cyan }} />
              </div>
              <h1 className="font-orbitron text-xl font-black mb-1" style={{ color: C.fg }}>
                管理员登录
              </h1>
              <p className="font-mono-code text-[10px]" style={{ color: C.dimmer }}>
                // ADMIN AUTHENTICATION REQUIRED
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Username */}
              <div>
                <label className="font-mono-code text-[10px] block mb-1.5" style={{ color: C.dimmer }}>
                  用户名 / 分机号
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="admin"
                  autoComplete="username"
                  className="w-full px-4 py-3 rounded-sm font-mono-code text-sm outline-none transition-all"
                  style={{
                    background: "oklch(0.07 0.025 240)",
                    border: `1px solid ${C.border}`,
                    color: C.fg,
                  }}
                  onFocus={e => (e.currentTarget.style.borderColor = C.blue)}
                  onBlur={e => (e.currentTarget.style.borderColor = C.border)}
                />
              </div>

              {/* Password */}
              <div>
                <label className="font-mono-code text-[10px] block mb-1.5" style={{ color: C.dimmer }}>
                  密码
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full px-4 py-3 pr-11 rounded-sm font-mono-code text-sm outline-none transition-all"
                    style={{
                      background: "oklch(0.07 0.025 240)",
                      border: `1px solid ${C.border}`,
                      color: C.fg,
                    }}
                    onFocus={e => (e.currentTarget.style.borderColor = C.blue)}
                    onBlur={e => (e.currentTarget.style.borderColor = C.border)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                    style={{ color: C.dim }}
                    onMouseEnter={e => (e.currentTarget.style.color = C.cyan)}
                    onMouseLeave={e => (e.currentTarget.style.color = C.dim)}
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-sm"
                  style={{ background: "oklch(0.62 0.24 25 / 0.1)", border: "1px solid oklch(0.62 0.24 25 / 0.4)" }}>
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: C.red }} />
                  <span className="font-mono-code text-[10px]" style={{ color: C.red }}>{error}</span>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-sm font-orbitron text-sm font-bold transition-all mt-2"
                style={{
                  background: loginMutation.isPending
                    ? "oklch(0.65 0.22 220 / 0.08)"
                    : "linear-gradient(135deg, oklch(0.65 0.22 220 / 0.22), oklch(0.72 0.18 195 / 0.18))",
                  border: `1px solid ${loginMutation.isPending ? C.border : C.blue}`,
                  color: loginMutation.isPending ? C.dim : C.cyan,
                  boxShadow: loginMutation.isPending ? "none" : `0 0 24px oklch(0.65 0.22 220 / 0.25)`,
                  cursor: loginMutation.isPending ? "not-allowed" : "pointer",
                }}
              >
                {loginMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> 验证中...</>
                ) : (
                  <><LogIn className="w-4 h-4" /> 进入管理控制台</>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ background: C.border }} />
              <span className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>SERVER INFO</span>
              <div className="flex-1 h-px" style={{ background: C.border }} />
            </div>

            {/* Server connection info */}
            <div className="space-y-2.5">
              {[
                {
                  icon: Server,
                  label: "SIP 呼叫地址",
                  value: serverInfo?.sipAddress ?? "加载中...",
                  color: C.blue,
                },
                {
                  icon: Wifi,
                  label: "H.323 呼叫地址",
                  value: serverInfo?.h323Address ?? "加载中...",
                  color: C.purple,
                },
                {
                  icon: Video,
                  label: "录播服务器",
                  value: serverInfo
                    ? `${serverInfo.recordingIp}:${serverInfo.recordingPort}`
                    : "加载中...",
                  color: C.green,
                },
              ].map(item => {
                const Icon = item.icon;
                return (
                  <div key={item.label}
                    className="flex items-center gap-3 px-3 py-2 rounded-sm"
                    style={{ background: "oklch(0.07 0.025 240 / 0.8)", border: `1px solid ${C.border}` }}>
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-3 h-3" style={{ color: item.color }} />
                    </div>
                    <span className="font-mono-code text-[9px] flex-shrink-0" style={{ color: C.dimmer }}>
                      {item.label}
                    </span>
                    <span className="font-mono-code text-[9px] font-bold ml-auto text-right truncate" style={{ color: item.color }}>
                      {item.value}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Recording status indicator */}
            <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-sm"
              style={{ background: "oklch(0.75 0.22 155 / 0.06)", border: "1px solid oklch(0.75 0.22 155 / 0.25)" }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse flex-shrink-0" style={{ background: C.green }} />
              <span className="font-mono-code text-[9px]" style={{ color: C.green }}>录播服务在线</span>
              <span className="font-mono-code text-[9px] ml-auto" style={{ color: C.dimmer }}>
                {serverInfo?.stunServer ?? "STUN 就绪"}
              </span>
            </div>
          </div>
        </div>

        {/* About link below card */}
        <div className="text-center mt-6">
          <a href="/about"
            className="font-mono-code text-[10px] transition-colors"
            style={{ color: C.dimmer, textDecoration: "none" }}
            onMouseEnter={e => (e.currentTarget.style.color = C.dim)}
            onMouseLeave={e => (e.currentTarget.style.color = C.dimmer)}>
            了解 SIP NEXUS 平台介绍 →
          </a>
        </div>
      </div>

      {/* ── Bottom status bar ── */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
        <div className="flex items-center gap-6 px-6 py-2.5 rounded-sm flex-wrap justify-center"
          style={{
            background: "oklch(0.08 0.025 240 / 0.85)",
            border: `1px solid ${C.border}`,
            backdropFilter: "blur(12px)",
          }}>
          {[
            { label: "SIP 服务", color: C.green },
            { label: "H.323 GK", color: C.green },
            { label: "录播引擎", color: C.cyan },
            { label: "NAT 穿透", color: C.orange },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: s.color }} />
              <span className="font-mono-code text-[9px]" style={{ color: C.dimmer }}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
