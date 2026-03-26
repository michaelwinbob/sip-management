import { useState, useEffect, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { SignalChainContainer, HistoricalSignalChain } from "@/components/SignalChainPanel";

// ── Duration formatter ──────────────────────────────────────────
function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// ── 24h mini bar chart ───────────────────────────────────────────────
function MiniCallChart({ alias }: { alias: string }) {
  const { data: cdrList = [] } = trpc.h323.cdrByAlias.useQuery({ alias }, {
    refetchInterval: 60000,
    staleTime: 30000,
  });

  // Build 24-bucket hourly histogram
  const buckets = Array(24).fill(0) as number[];
  const now = Date.now();
  cdrList.forEach(r => {
    const ts = new Date(r.start).getTime();
    const hoursAgo = (now - ts) / 3600000;
    if (hoursAgo >= 0 && hoursAgo < 24) {
      const idx = 23 - Math.floor(hoursAgo);
      buckets[idx]++;
    }
  });
  const maxVal = Math.max(...buckets, 1);
  const totalCalls = cdrList.length;
  const answeredCalls = cdrList.filter(r => r.disposition === "ANSWERED").length;

  return (
    <div className="mt-2 pt-2" style={{ borderTop: `1px solid ${CY.cyan}15` }}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-mono" style={{ color: CY.cyan + "55", fontSize: 9 }}>24H CALL HISTORY</span>
        <span className="text-xs font-mono" style={{ color: CY.cyan + "44", fontSize: 9 }}>
          {totalCalls} total · {answeredCalls} answered
        </span>
      </div>
      <div className="flex items-end gap-px" style={{ height: 20 }}>
        {buckets.map((count, i) => {
          const h = maxVal > 0 ? Math.max(2, Math.round((count / maxVal) * 18)) : 2;
          const isCurrentHour = i === 23;
          const color = count === 0 ? CY.cyan + "15" : isCurrentHour ? CY.yellow : CY.cyan;
          return (
            <div
              key={i}
              title={`${23 - i}h ago: ${count} calls`}
              style={{
                flex: 1,
                height: h,
                background: color,
                borderRadius: 1,
                boxShadow: count > 0 ? `0 0 3px ${color}88` : undefined,
                transition: "height 0.3s ease",
              }}
            />
          );
        })}
      </div>
      <div className="flex justify-between mt-0.5" style={{ color: CY.cyan + "33", fontSize: 8 }}>
        <span className="font-mono">-24h</span>
        <span className="font-mono">NOW</span>
      </div>
    </div>
  );
}

// ── Real-time call duration badge with over-limit alert ──────────────
const ALERT_THRESHOLD_SECONDS = 3600; // 60 minutes

function CallDurationBadge({ call, alias }: { call: { duration: number | string; state: string; channel: string; exten: string }; alias: string }) {
  const [elapsed, setElapsed] = useState(typeof call.duration === "number" ? call.duration : parseInt(String(call.duration), 10) || 0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const alertFiredRef = useRef(false);

  const createCallAlert = trpc.h323.createCallAlert.useMutation();

  useEffect(() => {
    const initElapsed = typeof call.duration === "number" ? call.duration : parseInt(String(call.duration), 10) || 0;
    setElapsed(initElapsed);
    alertFiredRef.current = initElapsed >= ALERT_THRESHOLD_SECONDS;
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setElapsed(e => {
        const next = e + 1;
        // Fire alert once when crossing threshold
        if (next >= ALERT_THRESHOLD_SECONDS && !alertFiredRef.current) {
          alertFiredRef.current = true;
          createCallAlert.mutate({
            alias,
            durationSeconds: next,
            channel: call.channel,
          });
        }
        return next;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [call.channel]);

  const isOverLimit = elapsed >= ALERT_THRESHOLD_SECONDS;
  const stateColor = call.state.toLowerCase().includes("up") || call.state.toLowerCase().includes("answer")
    ? CY.green
    : call.state.toLowerCase().includes("ring") || call.state.toLowerCase().includes("dial")
    ? CY.yellow
    : CY.orange;
  const timerColor = isOverLimit ? CY.red : CY.yellow;

  return (
    <div className="flex flex-col gap-1 mt-2 pt-2" style={{ borderTop: `1px solid ${CY.yellow}22` }}>
      {/* State badge */}
      <div className="flex items-center gap-2">
        <span
          className="px-2 py-0.5 rounded text-xs font-mono font-bold animate-pulse"
          style={{ background: stateColor + "22", color: stateColor, border: `1px solid ${stateColor}55`, textShadow: `0 0 6px ${stateColor}` }}>
          ● {call.state.toUpperCase()}
        </span>
        <span className="text-xs font-mono" style={{ color: CY.cyan + "66" }}>→ {call.exten}</span>
        {isOverLimit && (
          <span className="px-1.5 py-0.5 rounded text-xs font-mono font-bold animate-pulse"
            style={{ background: CY.red + "33", color: CY.red, border: `1px solid ${CY.red}66`, fontSize: 9 }}>
            ⚠ OVERTIME
          </span>
        )}
      </div>
      {/* Duration timer */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono" style={{ color: CY.cyan + "55" }}>⏱</span>
        <span
          className={`text-sm font-mono font-bold ${isOverLimit ? "animate-pulse" : ""}`}
          style={{ color: timerColor, textShadow: `0 0 8px ${timerColor}88`, letterSpacing: "0.1em" }}>
          {formatDuration(elapsed)}
        </span>
        <span className="text-xs font-mono" style={{ color: CY.cyan + "44" }}>LIVE</span>
        {isOverLimit && (
          <span className="text-xs font-mono" style={{ color: CY.red + "88", fontSize: 9 }}>60min阈值已超</span>
        )}
      </div>
    </div>
  );
}

// ── Endpoint expand detail panel ─────────────────────────────────
function EndpointDetailPanel({ alias }: { alias: string }) {
  const { data: cdrList = [], isLoading } = trpc.h323.cdrByAlias.useQuery({ alias }, {
    refetchInterval: 30000,
    staleTime: 15000,
  });
  const recent5 = cdrList.slice(0, 5);

  return (
    <div className="mt-2 pt-2 space-y-2" style={{ borderTop: `1px solid ${CY.cyan}22` }}>
      {/* Registration info */}
      <div className="grid grid-cols-2 gap-1 text-xs">
        <div style={{ color: CY.cyan + "55" }}>ALIAS TYPE</div>
        <div style={{ color: CY.cyan }}>E.164 / H.323ID</div>
        <div style={{ color: CY.cyan + "55" }}>PROTOCOL</div>
        <div style={{ color: CY.magenta }}>H.323 / SIP</div>
        <div style={{ color: CY.cyan + "55" }}>GK PORT</div>
        <div style={{ color: CY.green }}>TCP:1721 / UDP:1719</div>
        <div style={{ color: CY.cyan + "55" }}>PJSIP REG</div>
        <div style={{ color: CY.green }}>kamailio:5060</div>
      </div>
      {/* Recent CDR */}
      <div>
        <div className="text-xs font-mono mb-1" style={{ color: CY.orange + "88", fontSize: 9 }}>RECENT 5 CDR</div>
        {isLoading ? (
          <div className="text-xs" style={{ color: CY.cyan + "44" }}>Loading...</div>
        ) : recent5.length === 0 ? (
          <div className="text-xs" style={{ color: CY.cyan + "33" }}>No CDR records for this terminal</div>
        ) : (
          <div className="space-y-1">
            {recent5.map((r, i) => (
              <div key={i} className="flex items-center justify-between text-xs py-0.5 px-1 rounded"
                style={{ background: CY.orange + "08", border: `1px solid ${CY.orange}15` }}>
                <div className="flex items-center gap-1.5">
                  <span style={{ color: r.disposition === "ANSWERED" ? CY.green : CY.red, fontSize: 8 }}>
                    {r.disposition === "ANSWERED" ? "✓" : "✗"}
                  </span>
                  <span style={{ color: CY.orange }}>{r.src}</span>
                  <span style={{ color: CY.cyan + "44" }}>→</span>
                  <span style={{ color: CY.cyan }}>{r.dst}</span>
                </div>
                <div className="flex items-center gap-2" style={{ color: CY.cyan + "55", fontSize: 9 }}>
                  <span>{r.billsec}s</span>
                  <span>{new Date(r.start).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Endpoint card with live call status + mini chart + expandable detail ───
function EndpointCard({
  ep,
  activeCalls,
}: {
  ep: { id: number; alias: string; status: string; ipAddress?: string | null; aliasType?: string | null };
  activeCalls: { channel: string; exten: string; state: string; duration: number | string; context: string }[];
}) {
  const [expanded, setExpanded] = useState(false);

  // Match active call: channel contains alias (e.g. "OOH323/8001-xxx" or "PJSIP/8001-xxx")
  const activeCall = activeCalls.find(c =>
    c.channel.toLowerCase().includes(ep.alias.toLowerCase())
  );
  const isOnCall = !!activeCall;
  const borderColor = isOnCall ? CY.yellow : ep.status === "online" ? CY.magenta : CY.red;

  return (
    <div
      className="rounded-lg text-xs relative overflow-hidden cursor-pointer"
      style={{
        background: isOnCall ? CY.yellow + "08" : expanded ? CY.cyan + "06" : CY.magenta + "08",
        border: `1px solid ${borderColor}${isOnCall ? "66" : expanded ? "55" : "33"}`,
        boxShadow: isOnCall ? `0 0 12px ${CY.yellow}22` : expanded ? `0 0 8px ${CY.cyan}11` : undefined,
        transition: "all 0.3s ease",
      }}
      onClick={() => setExpanded(e => !e)}
    >
      <div className="p-3">
        {/* Top accent line */}
        {isOnCall && (
          <div className="absolute top-0 left-0 w-full h-0.5 animate-pulse"
            style={{ background: `linear-gradient(90deg, transparent, ${CY.yellow}, transparent)` }} />
        )}
        {/* Header row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StatusDot online={ep.status === "online"} />
            <GlowText color={isOnCall ? CY.yellow : CY.magenta}>{ep.alias}</GlowText>
          </div>
          <div className="flex items-center gap-2">
            {isOnCall ? (
              <span
                className="px-1.5 py-0.5 rounded text-xs font-mono font-bold"
                style={{ background: CY.yellow + "33", color: CY.yellow, border: `1px solid ${CY.yellow}66`, fontSize: 9 }}>
                ON CALL
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 rounded text-xs font-mono"
                style={{ background: CY.cyan + "11", color: CY.cyan + "66", border: `1px solid ${CY.cyan}22`, fontSize: 9 }}>
                IDLE
              </span>
            )}
            <ProtoBadge proto={ep.aliasType?.toUpperCase() || "E164"} />
            <span className="text-xs" style={{ color: CY.cyan + "33" }}>{expanded ? "▲" : "▼"}</span>
          </div>
        </div>
        {/* IP address */}
        <div className="mt-1 flex items-center gap-1" style={{ color: CY.cyan + "55" }}>
          <span>⏁</span>
          <span>{ep.ipAddress || "dynamic"}</span>
        </div>
        {/* Live call duration badge */}
        {isOnCall && activeCall && <CallDurationBadge call={activeCall} alias={ep.alias} />}
        {/* 24h mini chart */}
        <MiniCallChart alias={ep.alias} />
      </div>
      {/* Expandable detail panel */}
      {expanded && (
        <div className="px-3 pb-3" style={{ borderTop: `1px solid ${CY.cyan}15` }}
          onClick={e => e.stopPropagation()}>
          <EndpointDetailPanel alias={ep.alias} />
        </div>
      )}
    </div>
  );
}

// ── Cyberpunk color tokens ──────────────────────────────────────
const CY = {
  cyan: "#00f5ff",
  magenta: "#ff00ff",
  yellow: "#ffff00",
  green: "#00ff88",
  red: "#ff2244",
  orange: "#ff8800",
  bg: "#030712",
  panel: "#0a0f1e",
  border: "#1a2744",
  borderGlow: "#00f5ff33",
};

// ── Glowing text component ──────────────────────────────────────
function GlowText({ children, color = CY.cyan, size = "text-sm" }: { children: React.ReactNode; color?: string; size?: string }) {
  return (
    <span className={`font-mono font-bold ${size}`} style={{ color, textShadow: `0 0 8px ${color}88, 0 0 20px ${color}44` }}>
      {children}
    </span>
  );
}

// ── Status indicator ────────────────────────────────────────────
function StatusDot({ online, pulse = true }: { online: boolean; pulse?: boolean }) {
  const color = online ? CY.green : CY.red;
  return (
    <span className="relative inline-flex items-center justify-center w-3 h-3">
      {pulse && online && (
        <span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping"
          style={{ backgroundColor: color + "66" }} />
      )}
      <span className="relative inline-flex rounded-full w-2.5 h-2.5"
        style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }} />
    </span>
  );
}

// ── Metric card ─────────────────────────────────────────────────
function MetricCard({ label, value, unit, color, icon }: { label: string; value: string | number; unit?: string; color?: string; icon?: string }) {
  const c = color || CY.cyan;
  return (
    <div className="relative p-4 rounded-lg overflow-hidden"
      style={{ background: CY.panel, border: `1px solid ${c}33`, boxShadow: `0 0 15px ${c}11` }}>
      <div className="absolute top-0 left-0 w-full h-0.5" style={{ background: `linear-gradient(90deg, transparent, ${c}, transparent)` }} />
      <div className="text-xs font-mono mb-1" style={{ color: c + "99" }}>{icon} {label}</div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-mono font-bold" style={{ color: c, textShadow: `0 0 10px ${c}88` }}>{value}</span>
        {unit && <span className="text-xs font-mono" style={{ color: c + "66" }}>{unit}</span>}
      </div>
    </div>
  );
}

// ── Signal flow animation ────────────────────────────────────────
function SignalFlow({ from, to, active, protocol }: { from: string; to: string; active: boolean; protocol: string }) {
  const [pos, setPos] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setPos(p => (p + 2) % 100), 30);
    return () => clearInterval(id);
  }, [active]);

  const color = protocol === "H.323" ? CY.magenta : CY.cyan;
  return (
    <div className="flex items-center gap-2 py-1.5 px-3 rounded font-mono text-xs"
      style={{ background: "#0a0f1e", border: `1px solid ${color}22` }}>
      <StatusDot online={active} />
      <GlowText color={color}>{from}</GlowText>
      <div className="flex-1 relative h-4 overflow-hidden mx-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full h-px" style={{ background: `linear-gradient(90deg, ${color}11, ${color}66, ${color}11)` }} />
        </div>
        {active && (
          <div className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full transition-none"
            style={{ left: `${pos}%`, background: color, boxShadow: `0 0 8px ${color}`, transform: `translateX(-50%) translateY(-50%)` }} />
        )}
        <div className="absolute top-0 right-0 text-xs" style={{ color: color + "88" }}>
          {protocol}
        </div>
      </div>
      <GlowText color={color}>{to}</GlowText>
    </div>
  );
}

// ── Protocol badge ──────────────────────────────────────────────
function ProtoBadge({ proto }: { proto: string }) {
  const isH323 = proto.toLowerCase().includes("h323") || proto.toLowerCase().includes("h.323");
  const color = isH323 ? CY.magenta : CY.cyan;
  return (
    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold"
      style={{ background: color + "22", color, border: `1px solid ${color}44`, textShadow: `0 0 6px ${color}` }}>
      {proto}
    </span>
  );
}

// ── Scan line overlay ────────────────────────────────────────────
function ScanLines() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg opacity-5"
      style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,245,255,0.15) 2px, rgba(0,245,255,0.15) 4px)" }} />
  );
}

// ── Main Dashboard ──────────────────────────────────────────────
export default function H323Dashboard() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [showSignalChain, setShowSignalChain] = useState(true);
  const [expandedCdrIndex, setExpandedCdrIndex] = useState<number | null>(null);

  const { data: gwStatus, refetch: refetchStatus, dataUpdatedAt } = trpc.h323.gatewayStatus.useQuery(undefined, {
    refetchInterval: autoRefresh ? 8000 : false,
  });
  useEffect(() => { if (dataUpdatedAt) setLastRefresh(new Date(dataUpdatedAt)); }, [dataUpdatedAt]);
  const { data: gwEndpoints = [] } = trpc.h323.gatewayEndpoints.useQuery(undefined, {
    refetchInterval: autoRefresh ? 10000 : false,
  });
  const { data: activeCalls = [] } = trpc.h323.activeCalls.useQuery(undefined, {
    refetchInterval: autoRefresh ? 5000 : false,
  });
  const { data: cdrRecords = [] } = trpc.h323.cdr.useQuery(undefined, {
    refetchInterval: autoRefresh ? 30000 : false,
  });
  const { data: h323Logs = [] } = trpc.h323.logs.useQuery(undefined, {
    refetchInterval: autoRefresh ? 15000 : false,
  });
  const { data: dbEndpoints = [] } = trpc.h323.list.useQuery();

  const isRunning = gwStatus?.running ?? false;

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen p-6 font-mono" style={{ background: CY.bg, color: CY.cyan }}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <StatusDot online={isRunning} />
            <GlowText size="text-2xl" color={CY.magenta}>H.323 GATEWAY NEXUS</GlowText>
            <ProtoBadge proto="H.323" />
            <ProtoBadge proto="SIP" />
          </div>
          <div className="text-xs" style={{ color: CY.cyan + "66" }}>
            ASTERISK {gwStatus?.version?.replace("Asterisk ", "") || "—"} · GK:{" "}
            <span style={{ color: CY.yellow }}>{gwStatus?.gatekeeper || "DISCOVER"}</span>
            {" "}· PORT: <span style={{ color: CY.green }}>{gwStatus?.port || 1721}</span>
            {" "}· RAS: <span style={{ color: CY.green }}>{gwStatus?.rasPort || 1719}</span>
            {" "}· EXTERN: <span style={{ color: CY.orange }}>{gwStatus?.externIp || "115.190.186.60"}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs" style={{ color: CY.cyan + "55" }}>
            SYNC: {lastRefresh.toLocaleTimeString()}
          </span>
          <Button size="sm" variant="outline" onClick={() => setAutoRefresh(a => !a)}
            className="font-mono text-xs"
            style={{ borderColor: autoRefresh ? CY.green + "66" : CY.red + "66", color: autoRefresh ? CY.green : CY.red }}>
            {autoRefresh ? "⟳ AUTO" : "⏸ PAUSED"}
          </Button>
          <Link href="/h323/terminals">
            <Button size="sm" className="font-mono text-xs"
              style={{ background: CY.magenta + "22", border: `1px solid ${CY.magenta}66`, color: CY.magenta }}>
              ◈ TERMINALS
            </Button>
          </Link>
          <Link href="/h323/calls">
            <Button size="sm" className="font-mono text-xs"
              style={{ background: CY.cyan + "22", border: `1px solid ${CY.cyan}66`, color: CY.cyan }}>
              ◈ CALL TRACE
            </Button>
          </Link>
        </div>
      </div>

      {/* Status bar */}
      {!isRunning && (
        <div className="mb-4 p-3 rounded-lg text-sm font-mono flex items-center gap-2"
          style={{ background: CY.red + "22", border: `1px solid ${CY.red}66`, color: CY.red }}>
          ⚠ H.323 GATEWAY OFFLINE — {gwStatus?.error || "Asterisk not responding"}
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
        <MetricCard label="GW STATUS" value={isRunning ? "ONLINE" : "OFFLINE"} color={isRunning ? CY.green : CY.red} icon="◉" />
        <MetricCard label="ACTIVE CALLS" value={activeCalls.length} color={activeCalls.length > 0 ? CY.yellow : CY.cyan} icon="◈" />
        <MetricCard label="REGISTERED EP" value={dbEndpoints.length} color={CY.magenta} icon="◎" />
        <MetricCard label="CDR RECORDS" value={cdrRecords.length} color={CY.orange} icon="▤" />
        <MetricCard label="H.323 PORT" value={gwStatus?.port || 1721} color={CY.cyan} icon="⌁" />
        <MetricCard label="CODECS" value={gwStatus?.codecs?.split("|").length || 4} unit="active" color={CY.green} icon="♫" />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Signal Flow Diagram */}
        <div className="lg:col-span-2 relative rounded-lg p-4"
          style={{ background: CY.panel, border: `1px solid ${CY.border}`, boxShadow: `0 0 20px ${CY.cyan}08` }}>
          <ScanLines />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <GlowText color={CY.cyan}>◈ SIGNAL FLOW MATRIX</GlowText>
              <span className="text-xs px-2 py-0.5 rounded" style={{ background: CY.cyan + "22", color: CY.cyan + "88" }}>
                REAL-TIME
              </span>
            </div>
            <div className="space-y-2">
              <SignalFlow from="H.323 TERMINAL" to="ASTERISK GW" active={isRunning} protocol="H.323/Q.931" />
              <SignalFlow from="ASTERISK GW" to="KAMAILIO SIP" active={isRunning} protocol="SIP/UDP" />
              <SignalFlow from="KAMAILIO SIP" to="SIP ENDPOINT" active={isRunning} protocol="SIP/RTP" />
              {activeCalls.map((call, i) => (
                <SignalFlow key={i} from={call.channel.split("/")[1] || call.channel} to={call.exten} active={true} protocol="H.323→SIP" />
              ))}
            </div>

            {/* Protocol Stack */}
            <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${CY.border}` }}>
              <div className="text-xs mb-2" style={{ color: CY.cyan + "66" }}>PROTOCOL STACK</div>
              <div className="flex gap-2 flex-wrap">
                {["H.225/Q.931", "H.245", "RAS/UDP:1719", "H.323/TCP:1721", "SIP/UDP:5060", "RTP:10000-20000"].map(p => (
                  <ProtoBadge key={p} proto={p} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* GK Status Panel */}
        <div className="relative rounded-lg p-4"
          style={{ background: CY.panel, border: `1px solid ${CY.magenta}33`, boxShadow: `0 0 20px ${CY.magenta}08` }}>
          <ScanLines />
          <div className="relative z-10">
            <GlowText color={CY.magenta}>◎ GATEKEEPER STATUS</GlowText>
            <div className="mt-3 space-y-2 text-xs">
              {[
                { label: "GK MODE", value: gwStatus?.gatekeeper || "DISCOVER", color: CY.yellow },
                { label: "GK ID", value: "SIP-H323-GW", color: CY.cyan },
                { label: "H.323 PORT", value: `TCP:${gwStatus?.port || 1721}`, color: CY.green },
                { label: "RAS PORT", value: `UDP:${gwStatus?.rasPort || 1719}`, color: CY.green },
                { label: "EXTERN IP", value: gwStatus?.externIp || "115.190.186.60", color: CY.orange },
                { label: "CODECS", value: gwStatus?.codecs || "ulaw|alaw|g722|g729", color: CY.cyan },
                { label: "ACTIVE CALLS", value: String(gwStatus?.activeCalls ?? 0), color: activeCalls.length > 0 ? CY.yellow : CY.green },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex justify-between items-center py-1"
                  style={{ borderBottom: `1px solid ${CY.border}` }}>
                  <span style={{ color: CY.cyan + "66" }}>{label}</span>
                  <GlowText color={color}>{value}</GlowText>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Signal Chain Panel (Active Calls) ─────────────────────── */}
      <div className="relative rounded-lg p-4 mb-4"
        style={{ background: CY.panel, border: `1px solid ${CY.yellow}44`, boxShadow: `0 0 24px ${CY.yellow}08` }}>
        <ScanLines />
        <div className="relative z-10">
          {/* Section header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <GlowText color={CY.yellow} size="text-base">⛓ LIVE SIGNAL CHAIN TRACER</GlowText>
              {activeCalls.length > 0 && (
                <span
                  className="px-2 py-0.5 rounded text-xs font-mono font-bold animate-pulse"
                  style={{ background: CY.red + "33", color: CY.red, border: `1px solid ${CY.red}66` }}>
                  ● {activeCalls.length} LIVE
                </span>
              )}
              <span className="text-xs font-mono" style={{ color: CY.cyan + "55" }}>
                H.225 Q.931 → H.245 → SIP INVITE → RTP → REC
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowSignalChain(s => !s)}
                className="font-mono text-xs h-7 px-3"
                style={{ color: CY.yellow + "88", border: `1px solid ${CY.yellow}33` }}>
                {showSignalChain ? "▲ COLLAPSE" : "▼ EXPAND"}
              </Button>
              <Link href="/h323/calls">
                <Button size="sm" variant="ghost" className="font-mono text-xs h-7 px-3"
                  style={{ color: CY.orange + "88", border: `1px solid ${CY.orange}33` }}>
                  FULL TRACE →
                </Button>
              </Link>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 mb-4 pb-3"
            style={{ borderBottom: `1px solid ${CY.border}` }}>
            {[
              { color: "#aa44ff", label: "H.225 Q.931 信令建立" },
              { color: "#aa44ff", label: "H.245 能力协商" },
              { color: CY.cyan, label: "SIP INVITE 转换" },
              { color: CY.green, label: "RTP 媒体流" },
              { color: CY.orange, label: "录制接入" },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 4px ${color}` }} />
                <span className="text-xs font-mono" style={{ color: CY.cyan + "66" }}>{label}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 ml-auto">
              <span className="text-xs font-mono" style={{ color: CY.cyan + "44" }}>
                点击通话行展开 · 点击节点查看详情
              </span>
            </div>
          </div>

          {/* Signal chain content */}
          {showSignalChain && (
            <SignalChainContainer
              calls={activeCalls}
              records={cdrRecords}
            />
          )}
        </div>
      </div>

      {/* Registered Endpoints + CDR + Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Registered DB Endpoints */}
        <div className="relative rounded-lg p-4"
          style={{ background: CY.panel, border: `1px solid ${CY.magenta}33` }}>
          <ScanLines />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <GlowText color={CY.magenta}>◎ REGISTERED TERMINALS</GlowText>
              <Link href="/h323/terminals">
                <Button size="sm" variant="ghost" className="text-xs font-mono h-6 px-2"
                  style={{ color: CY.magenta + "88" }}>
                  MANAGE →
                </Button>
              </Link>
            </div>
            {dbEndpoints.length === 0 ? (
              <div className="text-center py-8 text-xs" style={{ color: CY.cyan + "44" }}>
                <div className="text-2xl mb-2">◎</div>
                NO TERMINALS REGISTERED
                <div className="mt-2">
                  <Link href="/h323/terminals">
                    <Button size="sm" className="text-xs font-mono"
                      style={{ background: CY.magenta + "22", border: `1px solid ${CY.magenta}66`, color: CY.magenta }}>
                      + ADD TERMINAL
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {/* Active call summary bar */}
                {activeCalls.length > 0 && (
                  <div className="flex items-center gap-2 px-2 py-1.5 rounded mb-1"
                    style={{ background: CY.yellow + "11", border: `1px solid ${CY.yellow}33` }}>
                    <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: CY.yellow, boxShadow: `0 0 6px ${CY.yellow}` }} />
                    <span className="text-xs font-mono" style={{ color: CY.yellow }}>
                      {activeCalls.length} ACTIVE CALL{activeCalls.length > 1 ? "S" : ""}
                    </span>
                    <span className="text-xs font-mono ml-auto" style={{ color: CY.cyan + "55" }}>
                      {activeCalls.map(c => c.channel.split("/")[1]?.split("-")[0] || c.channel).join(" · ")}
                    </span>
                  </div>
                )}
                {dbEndpoints.slice(0, 8).map((ep) => (
                  <EndpointCard key={ep.id} ep={ep} activeCalls={activeCalls} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent CDR */}
        <div className="relative rounded-lg p-4"
          style={{ background: CY.panel, border: `1px solid ${CY.orange}33` }}>
          <ScanLines />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <GlowText color={CY.orange}>▤ RECENT H.323 CDR</GlowText>
              <Link href="/h323/calls">
                <Button size="sm" variant="ghost" className="text-xs font-mono h-6 px-2"
                  style={{ color: CY.orange + "88" }}>
                  FULL TRACE →
                </Button>
              </Link>
            </div>
            {cdrRecords.length === 0 ? (
              <div className="text-center py-6 text-xs" style={{ color: CY.cyan + "44" }}>
                <div className="text-2xl mb-2">▤</div>
                NO CDR RECORDS YET
                <div className="mt-1" style={{ color: CY.cyan + "33" }}>Make H.323 calls to generate records</div>
              </div>
            ) : (
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {cdrRecords.slice(0, 8).map((rec, i) => (
                  <div key={i}>
                    <div
                      className="p-2 rounded text-xs cursor-pointer hover:bg-white/5 transition-colors"
                      style={{ background: CY.orange + "08", border: `1px solid ${expandedCdrIndex === i ? CY.orange + "66" : CY.orange + "22"}` }}
                      onClick={() => setExpandedCdrIndex(expandedCdrIndex === i ? null : i)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ProtoBadge proto={rec.protocol || "H323"} />
                          <GlowText color={CY.orange}>{rec.src}</GlowText>
                          <span style={{ color: CY.cyan + "66" }}>→</span>
                          <GlowText color={CY.cyan}>{rec.dst}</GlowText>
                          {rec.qosSnapshot?.h239Active && (
                            <span className="px-1 py-0.5 rounded" style={{ background: "#aa44ff22", color: "#aa44ff", border: "1px solid #aa44ff44", fontSize: 8 }}>H.239</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span style={{ color: rec.disposition === "ANSWERED" ? CY.green : CY.red }}>
                            {rec.disposition}
                          </span>
                          <span style={{ color: CY.orange + "66", fontSize: 9 }}>
                            {expandedCdrIndex === i ? "▲" : "▼ 信令链"}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 flex gap-3" style={{ color: CY.cyan + "55" }}>
                        <span>{rec.h323CallerIp || "—"}</span>
                        <span>{rec.billsec}s</span>
                        <span>{rec.start}</span>
                        {rec.qosSnapshot && (
                          <span style={{ color: rec.qosSnapshot.audioLossPct > 1 ? CY.orange : CY.green }}>
                            丢包 {rec.qosSnapshot.audioLossPct}%
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Historical signal chain replay */}
                    {expandedCdrIndex === i && (
                      <div className="mt-1 ml-2">
                        <HistoricalSignalChain record={rec} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* H.323 Logs */}
        <div className="relative rounded-lg p-4"
          style={{ background: CY.panel, border: `1px solid ${CY.cyan}22` }}>
          <ScanLines />
          <div className="relative z-10">
            <GlowText color={CY.cyan}>⌁ H.323 GATEWAY LOGS</GlowText>
            <div className="mt-3 space-y-1 max-h-52 overflow-y-auto font-mono text-xs"
              style={{ background: "#000a0f", borderRadius: "4px", padding: "8px" }}>
              {h323Logs.length === 0 ? (
                <div style={{ color: CY.cyan + "44" }}>No H.323 log entries yet...</div>
              ) : (
                h323Logs.slice(0, 20).map((log, i) => (
                  <div key={i} className="leading-5"
                    style={{ color: log.level === "error" ? CY.red : log.level === "warning" ? CY.yellow : CY.cyan + "88" }}>
                    <span style={{ color: CY.cyan + "44" }}>{new Date(log.timestamp).toLocaleTimeString()} </span>
                    {log.message}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
