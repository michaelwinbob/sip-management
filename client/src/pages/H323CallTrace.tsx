import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

const CY = {
  cyan: "#00f5ff", magenta: "#ff00ff", yellow: "#ffff00",
  green: "#00ff88", red: "#ff2244", orange: "#ff8800",
  blue: "#0088ff", purple: "#aa00ff",
  bg: "#030712", panel: "#0a0f1e", border: "#1a2744",
};

function GlowText({ children, color = CY.cyan, size = "text-sm" }: { children: React.ReactNode; color?: string; size?: string }) {
  return <span className={`font-mono font-bold ${size}`} style={{ color, textShadow: `0 0 8px ${color}88` }}>{children}</span>;
}

function StatusDot({ online }: { online: boolean }) {
  const color = online ? CY.green : CY.red;
  return (
    <span className="relative inline-flex items-center justify-center w-3 h-3">
      {online && <span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping" style={{ backgroundColor: color + "66" }} />}
      <span className="relative inline-flex rounded-full w-2.5 h-2.5" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }} />
    </span>
  );
}

// ── Signaling Chain Step ─────────────────────────────────────────
function SignalStep({
  step, label, detail, time, status, color, isLast
}: {
  step: number; label: string; detail?: string; time?: string; status: "done" | "active" | "pending" | "error"; color?: string; isLast?: boolean;
}) {
  const c = color || (status === "done" ? CY.green : status === "active" ? CY.yellow : status === "error" ? CY.red : CY.cyan + "44");
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold flex-shrink-0"
          style={{ background: c + "22", border: `2px solid ${c}`, color: c, boxShadow: status === "active" ? `0 0 12px ${c}` : "none" }}>
          {status === "done" ? "✓" : status === "error" ? "✗" : step}
        </div>
        {!isLast && <div className="w-0.5 flex-1 mt-1" style={{ background: `linear-gradient(180deg, ${c}88, ${c}22)`, minHeight: "24px" }} />}
      </div>
      <div className="pb-4 flex-1">
        <div className="flex items-center gap-2">
          <GlowText color={c}>{label}</GlowText>
          {time && <span className="text-xs" style={{ color: CY.cyan + "44" }}>{time}</span>}
        </div>
        {detail && <div className="mt-0.5 text-xs font-mono" style={{ color: CY.cyan + "66" }}>{detail}</div>}
      </div>
    </div>
  );
}

// ── Call Record Detail Panel ─────────────────────────────────────
function CallDetailPanel({ rec, onClose }: { rec: any; onClose: () => void }) {
  const isH323 = (rec.protocol || "").toLowerCase().includes("h323") || (rec.channel || "").toLowerCase().includes("ooh323");
  const isAnswered = rec.disposition === "ANSWERED";
  const startTs = rec.start ? new Date(rec.start) : null;
  const answerTs = rec.answer ? new Date(rec.answer) : null;
  const endTs = rec.end ? new Date(rec.end) : null;

  const steps = [
    { step: 1, label: "H.323 SETUP / INVITE", detail: `Caller: ${rec.h323Caller || rec.src || rec.clid} · IP: ${rec.h323CallerIp || "unknown"}`, time: startTs?.toLocaleTimeString(), status: "done" as const, color: CY.magenta },
    { step: 2, label: "Q.931 CALL PROCEEDING", detail: `Channel: ${rec.channel || "—"} · Context: ${rec.context || "—"}`, time: startTs?.toLocaleTimeString(), status: "done" as const, color: CY.cyan },
    { step: 3, label: "H.245 CAPABILITY EXCHANGE", detail: `Codecs negotiated · Logical channels opened`, time: startTs?.toLocaleTimeString(), status: "done" as const, color: CY.blue },
    { step: 4, label: "SIP INVITE → KAMAILIO", detail: `SIP/UDP:5060 · Dst: ${rec.dst || rec.exten || "—"} · DstChannel: ${rec.dstchannel || "—"}`, time: startTs?.toLocaleTimeString(), status: "done" as const, color: CY.cyan },
    { step: 5, label: isAnswered ? "SIP 200 OK / ANSWER" : "NO ANSWER / BUSY / FAILED", detail: isAnswered ? `Answer time: ${answerTs?.toLocaleTimeString() || "—"}` : `Disposition: ${rec.disposition}`, time: answerTs?.toLocaleTimeString() || endTs?.toLocaleTimeString(), status: isAnswered ? "done" as const : "error" as const, color: isAnswered ? CY.green : CY.red },
    { step: 6, label: "RTP MEDIA STREAM", detail: isAnswered ? `Duration: ${rec.billsec}s · Protocol: ${rec.protocol || "H323"}` : "No RTP established", time: answerTs?.toLocaleTimeString(), status: isAnswered ? "done" as const : "error" as const, color: isAnswered ? CY.green : CY.red },
    { step: 7, label: "CALL TEARDOWN / BYE", detail: `Total duration: ${rec.duration}s · Billable: ${rec.billsec}s`, time: endTs?.toLocaleTimeString(), status: "done" as const, color: CY.orange },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(3,7,18,0.95)" }}>
      <div className="relative w-full max-w-2xl mx-4 rounded-lg overflow-hidden"
        style={{ background: CY.panel, border: `1px solid ${CY.magenta}66`, boxShadow: `0 0 60px ${CY.magenta}22` }}>
        <div className="absolute top-0 left-0 w-full h-0.5" style={{ background: `linear-gradient(90deg, transparent, ${CY.magenta}, ${CY.cyan}, transparent)` }} />
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <GlowText color={CY.magenta} size="text-base">◈ CALL SIGNAL TRACE</GlowText>
              <div className="text-xs mt-0.5" style={{ color: CY.cyan + "55" }}>
                {rec.src || rec.clid} → {rec.dst} · {rec.start}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-2 py-1 rounded text-xs font-mono"
                style={{ background: isAnswered ? CY.green + "22" : CY.red + "22", color: isAnswered ? CY.green : CY.red, border: `1px solid ${isAnswered ? CY.green : CY.red}44` }}>
                {rec.disposition}
              </span>
              <button onClick={onClose} className="text-xs font-mono px-2 py-1 rounded"
                style={{ color: CY.cyan + "66", border: `1px solid ${CY.border}` }}>✕</button>
            </div>
          </div>

          {/* Call metadata */}
          <div className="grid grid-cols-3 gap-2 mb-5 text-xs font-mono">
            {[
              { label: "CALLER", value: rec.h323Caller || rec.src || rec.clid, color: CY.magenta },
              { label: "CALLEE", value: rec.dst, color: CY.cyan },
              { label: "CALLER IP", value: rec.h323CallerIp || "unknown", color: CY.orange },
              { label: "PROTOCOL", value: rec.protocol || "H.323", color: CY.yellow },
              { label: "DURATION", value: `${rec.duration}s`, color: CY.green },
              { label: "BILLABLE", value: `${rec.billsec}s`, color: CY.green },
            ].map(({ label, value, color }) => (
              <div key={label} className="p-2 rounded" style={{ background: color + "11", border: `1px solid ${color}22` }}>
                <div style={{ color: CY.cyan + "55" }}>{label}</div>
                <GlowText color={color}>{value}</GlowText>
              </div>
            ))}
          </div>

          {/* Signal chain */}
          <div className="p-4 rounded" style={{ background: "#000a0f", border: `1px solid ${CY.border}` }}>
            <div className="text-xs font-mono mb-3" style={{ color: CY.cyan + "66" }}>SIGNALING CHAIN</div>
            {steps.map((s, i) => (
              <SignalStep key={s.step} {...s} isLast={i === steps.length - 1} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Active Call Live Monitor ─────────────────────────────────────
function ActiveCallCard({ call }: { call: any }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return (
    <div className="p-3 rounded-lg" style={{ background: CY.yellow + "08", border: `1px solid ${CY.yellow}44`, boxShadow: `0 0 15px ${CY.yellow}11` }}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <StatusDot online={true} />
          <GlowText color={CY.yellow}>{call.channel}</GlowText>
        </div>
        <GlowText color={CY.green}>{fmt(elapsed)}</GlowText>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs font-mono">
        <div><span style={{ color: CY.cyan + "55" }}>DEST: </span><span style={{ color: CY.cyan }}>{call.exten}</span></div>
        <div><span style={{ color: CY.cyan + "55" }}>STATE: </span><span style={{ color: CY.yellow }}>{call.state}</span></div>
        <div><span style={{ color: CY.cyan + "55" }}>CTX: </span><span style={{ color: CY.cyan + "88" }}>{call.context}</span></div>
      </div>
      {/* Mini signal flow */}
      <div className="mt-2 flex items-center gap-1 text-xs font-mono">
        <span className="px-1.5 py-0.5 rounded" style={{ background: CY.magenta + "22", color: CY.magenta, border: `1px solid ${CY.magenta}44` }}>H.323</span>
        <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${CY.magenta}88, ${CY.cyan}88)` }} />
        <span className="px-1.5 py-0.5 rounded" style={{ background: CY.cyan + "22", color: CY.cyan, border: `1px solid ${CY.cyan}44` }}>ASTERISK</span>
        <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${CY.cyan}88, ${CY.green}88)` }} />
        <span className="px-1.5 py-0.5 rounded" style={{ background: CY.green + "22", color: CY.green, border: `1px solid ${CY.green}44` }}>SIP</span>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────
export default function H323CallTrace() {
  const [selectedRec, setSelectedRec] = useState<any>(null);
  const [filter, setFilter] = useState<"all" | "answered" | "missed">("all");
  const [search, setSearch] = useState("");

  const { data: activeCalls = [], refetch: refetchActive } = trpc.h323.activeCalls.useQuery(undefined, { refetchInterval: 5000 });
  const { data: cdrRecords = [], isLoading } = trpc.h323.cdr.useQuery(undefined, { refetchInterval: 30000 });

  const filtered = cdrRecords.filter(r => {
    const matchFilter = filter === "all" || (filter === "answered" && r.disposition === "ANSWERED") || (filter === "missed" && r.disposition !== "ANSWERED");
    const matchSearch = !search || r.src?.includes(search) || r.dst?.includes(search) || r.h323CallerIp?.includes(search) || r.h323Caller?.includes(search);
    return matchFilter && matchSearch;
  });

  const totalCalls = cdrRecords.length;
  const answeredCalls = cdrRecords.filter(r => r.disposition === "ANSWERED").length;
  const missedCalls = cdrRecords.filter(r => r.disposition !== "ANSWERED").length;
  const avgDuration = answeredCalls > 0 ? Math.round(cdrRecords.filter(r => r.disposition === "ANSWERED").reduce((a, r) => a + (r.billsec || 0), 0) / answeredCalls) : 0;

  return (
    <div className="min-h-screen p-6 font-mono" style={{ background: CY.bg, color: CY.cyan }}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link href="/h323">
              <button className="text-xs font-mono px-2 py-1 rounded" style={{ color: CY.cyan + "66", border: `1px solid ${CY.border}` }}>← NEXUS</button>
            </Link>
            <GlowText size="text-2xl" color={CY.orange}>◈ H.323 CALL TRACE CENTER</GlowText>
          </div>
          <div className="text-xs" style={{ color: CY.cyan + "55" }}>
            REAL-TIME SIGNALING MONITOR · H.323 ↔ SIP PROTOCOL BRIDGE
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: "TOTAL CALLS", value: totalCalls, color: CY.cyan },
          { label: "ANSWERED", value: answeredCalls, color: CY.green },
          { label: "MISSED/FAILED", value: missedCalls, color: CY.red },
          { label: "AVG DURATION", value: `${avgDuration}s`, color: CY.yellow },
        ].map(({ label, value, color }) => (
          <div key={label} className="p-3 rounded-lg" style={{ background: CY.panel, border: `1px solid ${color}33` }}>
            <div className="text-xs mb-1" style={{ color: color + "88" }}>{label}</div>
            <div className="text-2xl font-bold" style={{ color, textShadow: `0 0 10px ${color}88` }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Active Calls */}
      {activeCalls.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <GlowText color={CY.yellow}>◈ LIVE H.323 CALLS</GlowText>
            <span className="text-xs px-2 py-0.5 rounded animate-pulse"
              style={{ background: CY.yellow + "22", color: CY.yellow, border: `1px solid ${CY.yellow}44` }}>
              {activeCalls.length} ACTIVE
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeCalls.map((call, i) => <ActiveCallCard key={i} call={call} />)}
          </div>
        </div>
      )}

      {/* CDR Table */}
      <div className="relative rounded-lg overflow-hidden" style={{ background: CY.panel, border: `1px solid ${CY.border}` }}>
        <div className="p-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${CY.border}` }}>
          <GlowText color={CY.orange}>▤ CALL DETAIL RECORDS</GlowText>
          <div className="flex items-center gap-3">
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="SEARCH CALLER/IP..."
              className="px-3 py-1.5 rounded text-xs font-mono outline-none"
              style={{ background: "#000a0f", border: `1px solid ${CY.cyan}33`, color: CY.cyan, width: "180px" }} />
            <div className="flex rounded overflow-hidden" style={{ border: `1px solid ${CY.border}` }}>
              {(["all", "answered", "missed"] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className="px-3 py-1.5 text-xs font-mono"
                  style={{
                    background: filter === f ? CY.orange + "33" : "transparent",
                    color: filter === f ? CY.orange : CY.cyan + "55",
                    borderRight: f !== "missed" ? `1px solid ${CY.border}` : "none",
                  }}>
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr style={{ borderBottom: `1px solid ${CY.cyan}22`, background: CY.cyan + "08" }}>
                {["STATUS", "CALLER", "CALLEE", "CALLER IP", "PROTOCOL", "START TIME", "DURATION", "BILLABLE", "ACTIONS"].map(h => (
                  <th key={h} className="px-3 py-3 text-left" style={{ color: CY.cyan + "88" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="text-center py-12" style={{ color: CY.cyan + "44" }}>LOADING CDR DATA...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div style={{ color: CY.cyan + "44" }}>
                      <div className="text-3xl mb-2">◈</div>
                      <div>NO CALL RECORDS</div>
                      <div className="mt-1 text-xs" style={{ color: CY.cyan + "33" }}>Make H.323 calls to generate CDR records</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((rec, i) => {
                  const isAnswered = rec.disposition === "ANSWERED";
                  return (
                    <tr key={i} style={{ borderBottom: `1px solid ${CY.border}`, background: i % 2 === 0 ? "transparent" : CY.cyan + "04" }}>
                      <td className="px-3 py-3">
                        <span className="px-2 py-0.5 rounded text-xs"
                          style={{ background: isAnswered ? CY.green + "22" : CY.red + "22", color: isAnswered ? CY.green : CY.red, border: `1px solid ${isAnswered ? CY.green : CY.red}44` }}>
                          {isAnswered ? "✓ OK" : "✗ MISS"}
                        </span>
                      </td>
                      <td className="px-3 py-3"><GlowText color={CY.magenta}>{rec.h323Caller || rec.src || rec.clid}</GlowText></td>
                      <td className="px-3 py-3"><GlowText color={CY.cyan}>{rec.dst}</GlowText></td>
                      <td className="px-3 py-3" style={{ color: CY.orange }}>{rec.h323CallerIp || "—"}</td>
                      <td className="px-3 py-3">
                        <span className="px-1.5 py-0.5 rounded text-xs"
                          style={{ background: CY.magenta + "22", color: CY.magenta, border: `1px solid ${CY.magenta}44` }}>
                          {rec.protocol || "H.323"}
                        </span>
                      </td>
                      <td className="px-3 py-3" style={{ color: CY.cyan + "88" }}>{rec.start}</td>
                      <td className="px-3 py-3" style={{ color: CY.yellow }}>{rec.duration}s</td>
                      <td className="px-3 py-3" style={{ color: isAnswered ? CY.green : CY.cyan + "44" }}>{rec.billsec}s</td>
                      <td className="px-3 py-3">
                        <button onClick={() => setSelectedRec(rec)}
                          className="px-2 py-1 rounded text-xs font-mono"
                          style={{ background: CY.orange + "22", color: CY.orange, border: `1px solid ${CY.orange}44` }}>
                          TRACE ▶
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedRec && <CallDetailPanel rec={selectedRec} onClose={() => setSelectedRec(null)} />}
    </div>
  );
}
