import { useState, useEffect } from "react";

// ── Cyberpunk color tokens ──────────────────────────────────────
const CY = {
  cyan: "#00f5ff",
  magenta: "#ff00ff",
  yellow: "#ffff00",
  green: "#00ff88",
  red: "#ff2244",
  orange: "#ff8800",
  blue: "#4488ff",
  purple: "#aa44ff",
  bg: "#030712",
  panel: "#0a0f1e",
  panelDark: "#050d1a",
  border: "#1a2744",
};

// ── Types ────────────────────────────────────────────────────────
export interface RtpAudioQos {
  rxKbps: number;
  txKbps: number;
  lossPct: number;
  jitterMs: number;
  rttMs: number;
  source: string;
}

export interface H239DualStream {
  active: boolean;
  videoSupported: boolean;
  mainStreamKbps: number;
  contentStreamKbps: number;
  lossPct: number;
  jitterMs: number;
}

export interface QosSnapshot {
  audioRxKbps: number;
  audioTxKbps: number;
  audioLossPct: number;
  audioJitterMs: number;
  rttMs: number;
  videoRxKbps: number;
  videoTxKbps: number;
  videoLossPct: number;
  h239Active: boolean;
  peakAudioKbps: number;
  totalPackets: number;
  lostPackets: number;
  codecAudio: string;
  codecVideo: string | null;
}

export interface SignalPhaseData {
  phase: string;
  status: "done" | "error" | "pending";
  timestamp: string;
  detail: string;
}

export interface ActiveCallData {
  channel: string;
  context: string;
  exten: string;
  state: string;
  duration: string;
  rtpAudio?: RtpAudioQos;
  h239?: H239DualStream;
}

export interface CallRecordData {
  src?: string;
  dst?: string;
  h323CallerIp?: string;
  protocol?: string;
  billsec?: number;
  disposition?: string;
  clid?: string;
  dstchannel?: string;
  qosSnapshot?: QosSnapshot | null;
  signalPhases?: SignalPhaseData[];
  start?: string;
  answer?: string;
  end?: string;
  duration?: number;
}

interface SignalStep {
  id: string;
  phase: string;
  label: string;
  detail: string;
  color: string;
  icon: string;
  status: "done" | "active" | "pending" | "error";
  subSteps?: { label: string; value: string; color?: string }[];
}

// ── Animated particle along a line ──────────────────────────────
function FlowParticle({ color, speed = 40 }: { color: string; speed?: number }) {
  const [pos, setPos] = useState(Math.random() * 100);
  useEffect(() => {
    const id = setInterval(() => setPos(p => (p + speed / 100) % 100), 16);
    return () => clearInterval(id);
  }, [speed]);
  return (
    <div
      className="absolute top-1/2 w-2 h-2 rounded-full -translate-y-1/2 -translate-x-1/2 pointer-events-none"
      style={{
        left: `${pos}%`,
        background: color,
        boxShadow: `0 0 6px ${color}, 0 0 12px ${color}88`,
        transition: "none",
      }}
    />
  );
}

// ── Connector line between steps ────────────────────────────────
function StepConnector({ active, color, label, animated = true }: {
  active: boolean; color: string; label?: string; animated?: boolean;
}) {
  return (
    <div className="flex flex-col items-center" style={{ minWidth: 48, flex: 1 }}>
      <div className="relative w-full flex items-center" style={{ height: 24 }}>
        <div
          className="w-full h-px"
          style={{
            background: active
              ? `linear-gradient(90deg, ${color}44, ${color}, ${color}44)`
              : `${color}22`,
          }}
        />
        {active && animated && (
          <div className="absolute inset-0 overflow-hidden">
            <FlowParticle color={color} speed={35 + Math.random() * 20} />
          </div>
        )}
        <div
          className="absolute right-0 top-1/2 -translate-y-1/2"
          style={{
            width: 0, height: 0,
            borderTop: "4px solid transparent",
            borderBottom: "4px solid transparent",
            borderLeft: `6px solid ${active ? color : color + "33"}`,
          }}
        />
      </div>
      {label && (
        <div className="text-center mt-0.5" style={{ fontSize: 9, color: color + "88", whiteSpace: "nowrap" }}>
          {label}
        </div>
      )}
    </div>
  );
}

// ── QoS Meter bar ────────────────────────────────────────────────
function QosMeter({ value, max, color, label, unit }: {
  value: number; max: number; color: string; label: string; unit: string;
}) {
  const pct = Math.min(100, (value / max) * 100);
  const isWarning = pct > 70;
  const barColor = isWarning ? CY.orange : color;
  return (
    <div className="flex items-center gap-1.5" style={{ fontSize: 9 }}>
      <span style={{ color: CY.cyan + "55", minWidth: 60 }}>{label}</span>
      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: CY.border, minWidth: 40 }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: barColor,
            boxShadow: `0 0 4px ${barColor}88`,
          }}
        />
      </div>
      <span style={{ color: barColor, fontWeight: "bold", minWidth: 40, textAlign: "right" }}>
        {value}{unit}
      </span>
    </div>
  );
}

// ── Single step node ─────────────────────────────────────────────
function StepNode({ step, expanded, onToggle }: {
  step: SignalStep; expanded: boolean; onToggle: () => void;
}) {
  const statusColor =
    step.status === "done" ? CY.green
    : step.status === "active" ? step.color
    : step.status === "error" ? CY.red
    : CY.border;

  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (step.status !== "active") return;
    const id = setInterval(() => setPulse(p => !p), 800);
    return () => clearInterval(id);
  }, [step.status]);

  return (
    <div className="flex flex-col items-center" style={{ minWidth: 80 }}>
      <button
        onClick={onToggle}
        className="relative flex flex-col items-center justify-center rounded-lg cursor-pointer transition-all"
        style={{
          width: 72, height: 72,
          background: `radial-gradient(circle at 50% 40%, ${statusColor}22, ${CY.panelDark})`,
          border: `2px solid ${statusColor}${step.status === "active" ? "cc" : "66"}`,
          boxShadow: step.status === "active"
            ? `0 0 16px ${statusColor}66, 0 0 32px ${statusColor}22`
            : step.status === "done" ? `0 0 8px ${statusColor}33` : "none",
        }}
      >
        {step.status === "active" && (
          <div
            className="absolute inset-0 rounded-lg"
            style={{
              border: `2px solid ${statusColor}`,
              opacity: pulse ? 0.6 : 0,
              transition: "opacity 0.4s ease",
              transform: "scale(1.1)",
            }}
          />
        )}
        <div className="text-xl mb-0.5" style={{ textShadow: `0 0 8px ${statusColor}` }}>
          {step.icon}
        </div>
        <div
          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold"
          style={{
            background: statusColor,
            boxShadow: `0 0 6px ${statusColor}`,
            fontSize: 9, color: "#000",
          }}
        >
          {step.status === "done" ? "✓" : step.status === "active" ? "●" : step.status === "error" ? "✗" : "○"}
        </div>
      </button>

      <div className="mt-1.5 text-center" style={{ maxWidth: 80 }}>
        <div className="font-mono font-bold" style={{ fontSize: 9, color: statusColor, letterSpacing: "0.05em" }}>
          {step.phase}
        </div>
        <div className="font-mono" style={{ fontSize: 8, color: CY.cyan + "66", marginTop: 1 }}>
          {step.label}
        </div>
      </div>

      {expanded && step.subSteps && step.subSteps.length > 0 && (
        <div
          className="mt-2 rounded p-2 font-mono"
          style={{
            background: CY.panelDark,
            border: `1px solid ${statusColor}44`,
            minWidth: 150, maxWidth: 200,
            boxShadow: `0 4px 16px ${statusColor}22`,
          }}
        >
          <div className="text-xs mb-1.5 font-bold" style={{ color: statusColor }}>
            {step.detail}
          </div>
          {step.subSteps.map((s, i) => (
            <div
              key={i}
              className="flex justify-between items-center py-0.5"
              style={{ borderBottom: i < step.subSteps!.length - 1 ? `1px solid ${CY.border}` : "none" }}
            >
              <span style={{ fontSize: 9, color: CY.cyan + "66" }}>{s.label}</span>
              <span style={{ fontSize: 9, color: s.color || statusColor, fontWeight: "bold" }}>
                {s.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Build signal steps from LIVE call data ───────────────────────
function buildLiveSignalSteps(call: ActiveCallData, record?: CallRecordData): SignalStep[] {
  const channelParts = call.channel.split("/");
  const proto = channelParts[0] || "OOH323";
  const callerNum = channelParts[1]?.split("-")[0] || call.channel;
  const isH323 = proto.toUpperCase().includes("OOH323") || proto.toUpperCase().includes("H323");

  const durationMatch = call.duration.match(/(\d+)/);
  const durationSec = durationMatch ? parseInt(durationMatch[1]) : 0;
  const isAnswered = call.state === "Up" || call.state === "ANSWERED";
  const isRinging = call.state === "Ring" || call.state === "Ringing";

  const callerIp = record?.h323CallerIp || "—";
  const srcNum = record?.src || callerNum;
  const dstNum = record?.dst || call.exten;

  // RTP QoS data
  const rtp = call.rtpAudio;
  const h239 = call.h239;
  const hasH239 = h239?.active === true;

  // Loss color
  const lossColor = (pct: number) => pct > 2 ? CY.red : pct > 0.5 ? CY.orange : CY.green;

  return [
    {
      id: "h323-setup",
      phase: "H.225",
      label: "Q.931 SETUP",
      detail: "H.323 信令建立",
      color: CY.magenta,
      icon: "◉",
      status: "done",
      subSteps: [
        { label: "主叫号码", value: srcNum, color: CY.magenta },
        { label: "主叫 IP", value: callerIp },
        { label: "协议", value: isH323 ? "H.323/TCP" : "SIP/UDP" },
        { label: "端口", value: isH323 ? "1721" : "5060" },
        { label: "FastStart", value: "已启用", color: CY.green },
      ],
    },
    {
      id: "h245-cap",
      phase: "H.245",
      label: hasH239 ? "双流协商" : "能力协商",
      detail: hasH239 ? "H.245 + H.239 双流" : "媒体能力交换",
      color: CY.purple,
      icon: hasH239 ? "⌁⌁" : "⌁",
      status: "done",
      subSteps: [
        { label: "视频编解码", value: "H.264/H.263+", color: CY.cyan },
        { label: "音频编解码", value: "G.711/G.722", color: CY.cyan },
        {
          label: "H.239 双流",
          value: hasH239 ? "◉ 已激活" : h239?.videoSupported ? "○ 支持未激活" : "— 不支持",
          color: hasH239 ? CY.green : h239?.videoSupported ? CY.yellow : CY.cyan + "44",
        },
        ...(hasH239 ? [
          { label: "主流码率", value: `${h239!.mainStreamKbps} kbps`, color: CY.green },
          { label: "辅流码率", value: `${h239!.contentStreamKbps} kbps`, color: CY.cyan },
        ] : []),
        { label: "带宽", value: "1024 kbps" },
        { label: "H.245 隧道", value: "已启用", color: CY.green },
      ],
    },
    {
      id: "sip-invite",
      phase: "SIP",
      label: "INVITE",
      detail: "SIP 信令转换",
      color: CY.cyan,
      icon: "◈",
      status: "done",
      subSteps: [
        { label: "被叫号码", value: dstNum, color: CY.cyan },
        { label: "SIP 代理", value: "Kamailio" },
        { label: "传输", value: "UDP:5060" },
        { label: "SDP 协商", value: "已完成", color: CY.green },
        { label: "会话 ID", value: call.channel.split("-").pop() || "—" },
      ],
    },
    {
      id: "rtp-media",
      phase: "RTP",
      label: rtp ? `↓${rtp.rxKbps}k ↑${rtp.txKbps}k` : "媒体流",
      detail: "实时媒体传输 (RTP/RTCP)",
      color: CY.green,
      icon: "♫",
      status: isAnswered ? "active" : isRinging ? "done" : "pending",
      subSteps: rtp ? [
        { label: "音频接收", value: `${rtp.rxKbps} kbps`, color: CY.green },
        { label: "音频发送", value: `${rtp.txKbps} kbps`, color: CY.cyan },
        { label: "丢包率", value: `${rtp.lossPct}%`, color: lossColor(rtp.lossPct) },
        { label: "抖动", value: `${rtp.jitterMs} ms`, color: rtp.jitterMs > 20 ? CY.orange : CY.green },
        { label: "RTT", value: `${rtp.rttMs} ms`, color: rtp.rttMs > 100 ? CY.orange : CY.green },
        { label: "数据源", value: rtp.source === "pjsip" ? "PJSIP 实测" : "RTCP 估算", color: CY.cyan + "88" },
        ...(hasH239 ? [
          { label: "主流视频", value: `${h239!.mainStreamKbps} kbps`, color: CY.magenta },
          { label: "辅流内容", value: `${h239!.contentStreamKbps} kbps`, color: CY.purple },
          { label: "视频丢包", value: `${h239!.lossPct}%`, color: lossColor(h239!.lossPct) },
        ] : []),
        { label: "通话时长", value: call.duration || "0s", color: CY.yellow },
      ] : [
        { label: "状态", value: isAnswered ? "传输中" : "等待建立" },
        { label: "RTP 端口", value: "10000-20000" },
        { label: "RTCP", value: isAnswered ? "已启用" : "—" },
        { label: "通话时长", value: call.duration || "0s", color: CY.yellow },
      ],
    },
    {
      id: "recording",
      phase: "REC",
      label: "录制状态",
      detail: "录播系统接入",
      color: CY.orange,
      icon: "⏺",
      status: isAnswered && durationSec > 0 ? "active" : isAnswered ? "done" : "pending",
      subSteps: [
        { label: "录制账号", value: dstNum.startsWith("5") ? `录播 ${dstNum}` : dstNum, color: CY.orange },
        { label: "录制状态", value: isAnswered ? "◉ 录制中" : "○ 待接入", color: isAnswered ? CY.green : CY.orange + "66" },
        { label: "码流接收", value: isAnswered ? "已接收" : "—", color: isAnswered ? CY.green : CY.cyan + "44" },
        { label: "持续时长", value: call.duration || "—", color: CY.yellow },
        { label: "上下文", value: call.context || "h323-to-sip" },
      ],
    },
  ];
}

// ── Build signal steps from HISTORICAL CDR data ──────────────────
function buildHistoricalSignalSteps(record: CallRecordData): SignalStep[] {
  const isAnswered = record.disposition === "ANSWERED";
  const qos = record.qosSnapshot;
  const phases = record.signalPhases;
  const lossColor = (pct: number) => pct > 2 ? CY.red : pct > 0.5 ? CY.orange : CY.green;

  const getPhaseStatus = (phase: string): "done" | "error" | "pending" => {
    if (!phases) return isAnswered ? "done" : "error";
    const p = phases.find(p => p.phase === phase);
    return p?.status ?? (isAnswered ? "done" : "error");
  };

  return [
    {
      id: "h323-setup",
      phase: "H.225",
      label: "Q.931 SETUP",
      detail: "H.323 信令建立",
      color: CY.magenta,
      icon: "◉",
      status: "done",
      subSteps: [
        { label: "主叫号码", value: record.src || "—", color: CY.magenta },
        { label: "主叫 IP", value: record.h323CallerIp || "—" },
        { label: "协议", value: record.protocol || "H323" },
        { label: "开始时间", value: record.start || "—" },
        { label: "信令", value: "Q.931 SETUP", color: CY.green },
      ],
    },
    {
      id: "h245-cap",
      phase: "H.245",
      label: qos?.h239Active ? "双流协商" : "能力协商",
      detail: qos?.h239Active ? "H.245 + H.239 双流" : "媒体能力交换",
      color: CY.purple,
      icon: qos?.h239Active ? "⌁⌁" : "⌁",
      status: getPhaseStatus("H.245"),
      subSteps: [
        { label: "音频编解码", value: qos?.codecAudio || "G.711", color: CY.cyan },
        { label: "视频编解码", value: qos?.codecVideo || "—", color: qos?.codecVideo ? CY.cyan : CY.cyan + "44" },
        {
          label: "H.239 双流",
          value: qos?.h239Active ? "◉ 已激活" : "— 未激活",
          color: qos?.h239Active ? CY.green : CY.cyan + "44",
        },
        { label: "应答时间", value: record.answer || "—" },
      ],
    },
    {
      id: "sip-invite",
      phase: "SIP",
      label: "INVITE",
      detail: "SIP 信令转换",
      color: CY.cyan,
      icon: "◈",
      status: getPhaseStatus("SIP"),
      subSteps: [
        { label: "被叫号码", value: record.dst || "—", color: CY.cyan },
        { label: "SIP 代理", value: "Kamailio" },
        { label: "处置结果", value: record.disposition || "—", color: isAnswered ? CY.green : CY.red },
      ],
    },
    {
      id: "rtp-media",
      phase: "RTP",
      label: qos ? `↓${qos.audioRxKbps}k` : "媒体流",
      detail: "RTP 媒体传输记录",
      color: CY.green,
      icon: "♫",
      status: isAnswered ? "done" : "pending",
      subSteps: qos ? [
        { label: "音频接收", value: `${qos.audioRxKbps} kbps`, color: CY.green },
        { label: "音频发送", value: `${qos.audioTxKbps} kbps`, color: CY.cyan },
        { label: "峰值码率", value: `${qos.peakAudioKbps} kbps`, color: CY.yellow },
        { label: "丢包率", value: `${qos.audioLossPct}%`, color: lossColor(qos.audioLossPct) },
        { label: "抖动", value: `${qos.audioJitterMs} ms` },
        { label: "RTT", value: `${qos.rttMs} ms` },
        { label: "总包数", value: `${qos.totalPackets}` },
        { label: "丢包数", value: `${qos.lostPackets}`, color: qos.lostPackets > 0 ? CY.orange : CY.green },
        ...(qos.h239Active ? [
          { label: "视频接收", value: `${qos.videoRxKbps} kbps`, color: CY.magenta },
          { label: "视频丢包", value: `${qos.videoLossPct}%`, color: lossColor(qos.videoLossPct) },
        ] : []),
      ] : [
        { label: "状态", value: isAnswered ? "已传输" : "未建立" },
        { label: "通话时长", value: `${record.billsec || 0}s` },
      ],
    },
    {
      id: "recording",
      phase: "REC",
      label: "录制状态",
      detail: "录播系统记录",
      color: CY.orange,
      icon: "⏺",
      status: isAnswered && (record.billsec || 0) > 0 ? "done" : "pending",
      subSteps: [
        { label: "录制账号", value: record.dst || "—", color: CY.orange },
        { label: "录制时长", value: `${record.billsec || 0}s`, color: CY.yellow },
        { label: "结束时间", value: record.end || "—" },
        { label: "处置", value: record.disposition || "—", color: isAnswered ? CY.green : CY.red },
      ],
    },
  ];
}

// ── RTP QoS Panel (live call) ────────────────────────────────────
function RtpQosPanel({ rtp, h239 }: { rtp?: RtpAudioQos; h239?: H239DualStream }) {
  if (!rtp) return null;
  const lossColor = (pct: number) => pct > 2 ? CY.red : pct > 0.5 ? CY.orange : CY.green;
  return (
    <div
      className="mt-3 rounded p-3 font-mono"
      style={{
        background: `linear-gradient(135deg, ${CY.green}08, ${CY.panelDark})`,
        border: `1px solid ${CY.green}33`,
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <span style={{ color: CY.green, fontSize: 9, fontWeight: "bold", letterSpacing: "0.1em" }}>
          ♫ RTP QoS MONITOR
        </span>
        <span
          className="px-1 py-0.5 rounded text-xs"
          style={{
            background: CY.green + "22",
            color: CY.green + "88",
            fontSize: 8,
            border: `1px solid ${CY.green}33`,
          }}
        >
          {rtp.source === "pjsip" ? "PJSIP 实测" : "RTCP 估算"}
        </span>
        {h239?.active && (
          <span
            className="px-1 py-0.5 rounded text-xs"
            style={{
              background: CY.purple + "22",
              color: CY.purple,
              fontSize: 8,
              border: `1px solid ${CY.purple}44`,
            }}
          >
            H.239 双流
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 gap-1">
        <QosMeter value={rtp.rxKbps} max={128} color={CY.green} label="音频接收" unit=" kbps" />
        <QosMeter value={rtp.txKbps} max={128} color={CY.cyan} label="音频发送" unit=" kbps" />
        <QosMeter value={rtp.lossPct} max={5} color={lossColor(rtp.lossPct)} label="丢包率" unit="%" />
        <QosMeter value={rtp.jitterMs} max={50} color={rtp.jitterMs > 20 ? CY.orange : CY.green} label="抖动" unit=" ms" />
        <QosMeter value={rtp.rttMs} max={200} color={rtp.rttMs > 100 ? CY.orange : CY.green} label="RTT" unit=" ms" />
        {h239?.active && (
          <>
            <div className="my-1 h-px" style={{ background: CY.purple + "33" }} />
            <QosMeter value={h239.mainStreamKbps} max={2048} color={CY.magenta} label="主流(摄像头)" unit=" kbps" />
            <QosMeter value={h239.contentStreamKbps} max={1024} color={CY.purple} label="辅流(内容)" unit=" kbps" />
            <QosMeter value={h239.lossPct} max={5} color={lossColor(h239.lossPct)} label="视频丢包" unit="%" />
          </>
        )}
      </div>
    </div>
  );
}

// ── Main SignalChainPanel (LIVE) ─────────────────────────────────
interface SignalChainPanelProps {
  call: ActiveCallData;
  record?: CallRecordData;
  defaultExpanded?: boolean;
}

export function SignalChainPanel({ call, record, defaultExpanded = false }: SignalChainPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [showQos, setShowQos] = useState(false);
  const steps = buildLiveSignalSteps(call, record);

  const channelParts = call.channel.split("/");
  const proto = channelParts[0] || "OOH323";
  const callerNum = channelParts[1]?.split("-")[0] || call.channel;
  const isH323 = proto.toUpperCase().includes("OOH323") || proto.toUpperCase().includes("H323");
  const callColor = isH323 ? CY.magenta : CY.cyan;
  const hasH239 = call.h239?.active === true;
  const hasQos = !!call.rtpAudio;

  const activeSteps = steps.filter(s => s.status === "active" || s.status === "done").length;
  const totalSteps = steps.length;

  return (
    <div
      className="rounded-lg overflow-hidden font-mono"
      style={{
        background: CY.panelDark,
        border: `1px solid ${callColor}44`,
        boxShadow: `0 0 20px ${callColor}11`,
      }}
    >
      {/* Call header row */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors"
        style={{ background: `linear-gradient(90deg, ${callColor}11, transparent)` }}
      >
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-3 h-3">
            <span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping" style={{ backgroundColor: callColor + "66" }} />
            <span className="relative inline-flex rounded-full w-2.5 h-2.5" style={{ backgroundColor: callColor, boxShadow: `0 0 6px ${callColor}` }} />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold" style={{ color: callColor }}>{callerNum}</span>
              <span style={{ color: CY.cyan + "55", fontSize: 10 }}>──▶</span>
              <span className="text-xs font-bold" style={{ color: CY.cyan }}>{call.exten}</span>
              <span className="px-1.5 py-0.5 rounded text-xs font-bold ml-1" style={{ background: callColor + "22", color: callColor, border: `1px solid ${callColor}44`, fontSize: 9 }}>
                {isH323 ? "H.323" : "SIP"}
              </span>
              {hasH239 && (
                <span className="px-1.5 py-0.5 rounded text-xs font-bold" style={{ background: CY.purple + "22", color: CY.purple, border: `1px solid ${CY.purple}44`, fontSize: 9 }}>
                  H.239
                </span>
              )}
              {hasQos && (
                <span className="px-1.5 py-0.5 rounded text-xs font-bold" style={{ background: CY.green + "22", color: CY.green, border: `1px solid ${CY.green}44`, fontSize: 9 }}>
                  ↓{call.rtpAudio!.rxKbps}k
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5" style={{ fontSize: 9, color: CY.cyan + "55" }}>
              <span>{call.state}</span>
              <span>⏱ {call.duration}</span>
              {hasQos && <span style={{ color: call.rtpAudio!.lossPct > 1 ? CY.orange : CY.green }}>丢包 {call.rtpAudio!.lossPct}%</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-24 h-1.5 rounded-full overflow-hidden" style={{ background: CY.border }}>
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(activeSteps / totalSteps) * 100}%`, background: `linear-gradient(90deg, ${callColor}, ${CY.green})`, boxShadow: `0 0 6px ${callColor}` }} />
            </div>
            <span style={{ fontSize: 9, color: CY.cyan + "66" }}>{activeSteps}/{totalSteps}</span>
          </div>
          <span className="text-xs transition-transform duration-200" style={{ color: callColor + "88", transform: expanded ? "rotate(180deg)" : "rotate(0deg)", display: "inline-block" }}>▼</span>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-2">
          {/* Chain label */}
          <div className="flex items-center gap-2 mb-4">
            <div className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${callColor}44, transparent)` }} />
            <span style={{ fontSize: 9, color: CY.cyan + "55", letterSpacing: "0.1em" }}>LIVE SIGNAL CHAIN · CLICK NODE TO EXPAND</span>
            <div className="h-px flex-1" style={{ background: `linear-gradient(90deg, transparent, ${callColor}44)` }} />
          </div>

          {/* Horizontal chain */}
          <div className="flex items-start justify-between overflow-x-auto pb-2" style={{ gap: 0 }}>
            {steps.map((step, i) => {
              const isLast = i === steps.length - 1;
              const connActive = step.status === "done" || step.status === "active";
              const connColor = step.status === "done" ? CY.green : step.status === "active" ? step.color : CY.border;
              const connLabels = ["Q.931→H.245", "H.245→SIP", "SIP→RTP", "RTP→REC"];
              return (
                <div key={step.id} className="flex items-start" style={{ flex: isLast ? "0 0 auto" : 1 }}>
                  <StepNode step={step} expanded={expandedStep === step.id} onToggle={() => setExpandedStep(expandedStep === step.id ? null : step.id)} />
                  {!isLast && (
                    <div style={{ flex: 1, paddingTop: 24 }}>
                      <StepConnector active={connActive} color={connColor} label={connLabels[i]} animated={step.status === "active"} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* QoS toggle */}
          {hasQos && (
            <button
              onClick={() => setShowQos(s => !s)}
              className="mt-2 px-3 py-1 rounded text-xs font-mono transition-all"
              style={{
                background: showQos ? CY.green + "22" : "transparent",
                color: CY.green,
                border: `1px solid ${CY.green}44`,
                fontSize: 9,
              }}
            >
              {showQos ? "▲ 收起 QoS 监控" : "▼ 展开 RTP QoS 监控"}
            </button>
          )}
          {showQos && <RtpQosPanel rtp={call.rtpAudio} h239={call.h239} />}

          {/* Bottom info bar */}
          <div className="mt-3 pt-3 flex flex-wrap gap-x-4 gap-y-1" style={{ borderTop: `1px solid ${CY.border}`, fontSize: 9 }}>
            {[
              { label: "主叫", value: callerNum, color: callColor },
              { label: "被叫", value: call.exten, color: CY.cyan },
              { label: "主叫 IP", value: record?.h323CallerIp || "—", color: CY.orange },
              { label: "协议", value: isH323 ? "H.323/SIP" : "SIP", color: CY.magenta },
              { label: "状态", value: call.state, color: call.state === "Up" ? CY.green : CY.yellow },
              { label: "时长", value: call.duration, color: CY.green },
              ...(hasH239 ? [{ label: "H.239", value: "双流激活", color: CY.purple }] : []),
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-1">
                <span style={{ color: CY.cyan + "44" }}>{label}:</span>
                <span style={{ color, fontWeight: "bold" }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Historical CDR Signal Chain Panel ────────────────────────────
interface HistoricalSignalChainProps {
  record: CallRecordData;
}

export function HistoricalSignalChain({ record }: HistoricalSignalChainProps) {
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const steps = buildHistoricalSignalSteps(record);
  const isAnswered = record.disposition === "ANSWERED";
  const callColor = isAnswered ? CY.green : CY.red;
  const qos = record.qosSnapshot;

  return (
    <div
      className="rounded-lg overflow-hidden font-mono"
      style={{
        background: CY.panelDark,
        border: `1px solid ${callColor}33`,
        boxShadow: `0 0 12px ${callColor}08`,
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center justify-between"
        style={{ background: `linear-gradient(90deg, ${callColor}11, transparent)` }}
      >
        <div className="flex items-center gap-3">
          <span style={{ color: callColor, fontSize: 14 }}>{isAnswered ? "✓" : "✗"}</span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold" style={{ color: callColor }}>{record.src || "—"}</span>
              <span style={{ color: CY.cyan + "55", fontSize: 10 }}>──▶</span>
              <span className="text-xs font-bold" style={{ color: CY.cyan }}>{record.dst || "—"}</span>
              <span className="px-1.5 py-0.5 rounded" style={{ background: callColor + "22", color: callColor, border: `1px solid ${callColor}44`, fontSize: 9 }}>
                {record.disposition || "—"}
              </span>
              {qos?.h239Active && (
                <span className="px-1.5 py-0.5 rounded" style={{ background: CY.purple + "22", color: CY.purple, border: `1px solid ${CY.purple}44`, fontSize: 9 }}>
                  H.239
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5" style={{ fontSize: 9, color: CY.cyan + "44" }}>
              <span>{record.start || "—"}</span>
              <span>时长 {record.billsec || 0}s</span>
              {qos && <span style={{ color: qos.audioLossPct > 1 ? CY.orange : CY.green }}>丢包 {qos.audioLossPct}%</span>}
            </div>
          </div>
        </div>
        <div style={{ fontSize: 9, color: CY.cyan + "44" }}>历史回放</div>
      </div>

      {/* Chain */}
      <div className="px-4 pb-4 pt-2">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${callColor}33, transparent)` }} />
          <span style={{ fontSize: 9, color: CY.cyan + "44", letterSpacing: "0.1em" }}>HISTORICAL SIGNAL CHAIN · CLICK NODE TO EXPAND</span>
          <div className="h-px flex-1" style={{ background: `linear-gradient(90deg, transparent, ${callColor}33)` }} />
        </div>

        <div className="flex items-start justify-between overflow-x-auto pb-2" style={{ gap: 0 }}>
          {steps.map((step, i) => {
            const isLast = i === steps.length - 1;
            const connActive = step.status === "done";
            const connColor = step.status === "done" ? CY.green : step.status === "error" ? CY.red : CY.border;
            const connLabels = ["Q.931→H.245", "H.245→SIP", "SIP→RTP", "RTP→REC"];
            return (
              <div key={step.id} className="flex items-start" style={{ flex: isLast ? "0 0 auto" : 1 }}>
                <StepNode step={step} expanded={expandedStep === step.id} onToggle={() => setExpandedStep(expandedStep === step.id ? null : step.id)} />
                {!isLast && (
                  <div style={{ flex: 1, paddingTop: 24 }}>
                    <StepConnector active={connActive} color={connColor} label={connLabels[i]} animated={false} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* QoS summary for historical */}
        {qos && (
          <div className="mt-3 pt-3 flex flex-wrap gap-x-4 gap-y-1" style={{ borderTop: `1px solid ${CY.border}`, fontSize: 9 }}>
            {[
              { label: "音频接收", value: `${qos.audioRxKbps}kbps`, color: CY.green },
              { label: "峰值码率", value: `${qos.peakAudioKbps}kbps`, color: CY.yellow },
              { label: "丢包率", value: `${qos.audioLossPct}%`, color: qos.audioLossPct > 1 ? CY.orange : CY.green },
              { label: "RTT", value: `${qos.rttMs}ms`, color: CY.cyan },
              { label: "编解码", value: qos.codecAudio, color: CY.cyan },
              ...(qos.h239Active ? [
                { label: "视频接收", value: `${qos.videoRxKbps}kbps`, color: CY.magenta },
                { label: "视频编解码", value: qos.codecVideo || "H.264", color: CY.purple },
              ] : []),
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-1">
                <span style={{ color: CY.cyan + "44" }}>{label}:</span>
                <span style={{ color, fontWeight: "bold" }}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Multi-call signal chain container ───────────────────────────
interface SignalChainContainerProps {
  calls: ActiveCallData[];
  records?: CallRecordData[];
}

export function SignalChainContainer({ calls, records = [] }: SignalChainContainerProps) {
  if (calls.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center py-12 rounded-lg font-mono"
        style={{ background: CY.panelDark, border: `1px solid ${CY.border}` }}
      >
        <div className="text-3xl mb-3" style={{ color: CY.cyan + "33" }}>◎</div>
        <div className="text-sm" style={{ color: CY.cyan + "44" }}>NO ACTIVE H.323 CALLS</div>
        <div className="text-xs mt-1" style={{ color: CY.cyan + "22" }}>
          Signal chain will appear when calls are established
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {calls.map((call, i) => {
        const channelParts = call.channel.split("/");
        const callerNum = channelParts[1]?.split("-")[0] || call.channel;
        const matchedRecord = records.find(r => r.src === callerNum || r.dst === call.exten);
        return (
          <SignalChainPanel
            key={`${call.channel}-${i}`}
            call={call}
            record={matchedRecord}
            defaultExpanded={i === 0}
          />
        );
      })}
    </div>
  );
}
