/**
 * DiagnosticCenter.tsx
 * SIP 诊断测试号码中心
 * 拨打 9000-9003 进行连通性测试，后台自动记录并分析问题
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// ─── Types ────────────────────────────────────────────────────────────────────
interface DiagnosticCall {
  id: number;
  test_number: string;
  caller_number: string;
  caller_ip: string;
  caller_ua: string;
  call_start: string;
  call_end: string | null;
  duration_sec: number;
  codec_audio: string;
  codec_video: string;
  test_result: "success" | "failed" | "timeout" | "no_audio" | "no_video";
  diagnosis: string | null;
  created_at: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const TEST_NUMBER_INFO: Record<string, { label: string; desc: string; color: string }> = {
  "9000": { label: "综合诊断", desc: "音频回声 + 播报号码", color: "text-cyan-400" },
  "9001": { label: "音频回声", desc: "听到自己声音，验证编解码", color: "text-green-400" },
  "9002": { label: "号码公告", desc: "系统播报您的号码", color: "text-yellow-400" },
  "9003": { label: "视频回环", desc: "看到自己画面，验证视频", color: "text-purple-400" },
};

const RESULT_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  success: { label: "成功", color: "text-green-400", bg: "bg-green-400/10 border-green-400/30" },
  failed: { label: "失败", color: "text-red-400", bg: "bg-red-400/10 border-red-400/30" },
  timeout: { label: "超时", color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/30" },
  no_audio: { label: "无音频", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/30" },
  no_video: { label: "无视频", color: "text-purple-400", bg: "bg-purple-400/10 border-purple-400/30" },
};

function formatTime(ts: string) {
  if (!ts) return "—";
  return new Date(ts).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatDuration(sec: number) {
  if (!sec) return "0s";
  if (sec < 60) return `${sec}s`;
  return `${Math.floor(sec / 60)}m${sec % 60}s`;
}

function detectDeviceType(ua: string): string {
  if (!ua) return "未知";
  const u = ua.toLowerCase();
  if (u.includes("linphone")) return "Linphone";
  if (u.includes("zoiper")) return "Zoiper";
  if (u.includes("microsip")) return "MicroSIP";
  if (u.includes("polycom")) return "Polycom";
  if (u.includes("cisco")) return "Cisco";
  if (u.includes("asterisk")) return "Asterisk";
  if (u.includes("android")) return "Android";
  if (u.includes("ios") || u.includes("iphone")) return "iOS";
  return ua.split("/")[0] || "未知";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="bg-[#0d1117] border border-cyan-500/20 rounded-lg p-4 flex flex-col gap-1">
      <div className="text-xs text-gray-500 uppercase tracking-widest">{label}</div>
      <div className={`text-2xl font-bold font-mono ${color ?? "text-cyan-400"}`}>{value}</div>
      {sub && <div className="text-xs text-gray-600">{sub}</div>}
    </div>
  );
}

function TestNumberCard({ num, info, stats }: {
  num: string;
  info: { label: string; desc: string; color: string };
  stats?: { count: number; success: number; avg_duration: number };
}) {
  const successRate = stats && stats.count > 0 ? Math.round((stats.success / stats.count) * 100) : null;
  return (
    <div className="bg-[#0d1117] border border-cyan-500/20 rounded-lg p-4 flex flex-col gap-2 hover:border-cyan-400/40 transition-colors">
      <div className="flex items-center justify-between">
        <span className={`text-2xl font-bold font-mono ${info.color}`}>{num}</span>
        {successRate !== null && (
          <span className={`text-xs font-mono ${successRate >= 80 ? "text-green-400" : successRate >= 50 ? "text-yellow-400" : "text-red-400"}`}>
            {successRate}% 成功率
          </span>
        )}
      </div>
      <div className="text-sm font-semibold text-gray-200">{info.label}</div>
      <div className="text-xs text-gray-500">{info.desc}</div>
      {stats && (
        <div className="flex gap-3 mt-1 text-xs text-gray-500">
          <span>共 <span className="text-gray-300 font-mono">{stats.count}</span> 次</span>
          <span>均时长 <span className="text-gray-300 font-mono">{formatDuration(Math.round(stats.avg_duration || 0))}</span></span>
        </div>
      )}
      {!stats && (
        <div className="text-xs text-gray-600 italic">尚无测试记录</div>
      )}
    </div>
  );
}

function ResultBadge({ result }: { result: string }) {
  const cfg = RESULT_CONFIG[result] ?? RESULT_CONFIG.failed;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono border ${cfg.bg} ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

function DiagnosisPanel({ call }: { call: DiagnosticCall }) {
  const issues: string[] = [];
  const suggestions: string[] = [];

  if (call.test_result !== "success") {
    if (call.duration_sec === 0) {
      issues.push("通话时长为 0 秒，呼叫未能建立媒体流");
      suggestions.push("检查终端是否正确注册到 Kamailio（查看注册状态页面）");
      suggestions.push("确认终端防火墙未拦截 UDP 5060 端口");
      suggestions.push("检查 NAT 穿透配置（STUN/TURN 服务器）");
    } else if (call.duration_sec < 3) {
      issues.push(`通话时长仅 ${call.duration_sec} 秒，可能存在单向音频或媒体协商失败`);
      suggestions.push("检查 RTP 端口范围（10000-20000）是否开放");
      suggestions.push("确认 SDP 中的媒体 IP 地址可被对端访问");
    }
    if (call.test_result === "no_audio") {
      issues.push("检测到无音频");
      suggestions.push("检查终端麦克风权限和音频设备");
      suggestions.push("确认编解码协商结果（当前：" + (call.codec_audio || "未知") + "）");
    }
    if (call.test_result === "no_video") {
      issues.push("检测到无视频");
      suggestions.push("检查终端摄像头权限");
      suggestions.push("确认视频编解码是否启用（H.264/VP8）");
    }
  } else {
    issues.push("✓ 通话建立成功");
    if (call.codec_audio) {
      issues.push(`✓ 音频编解码：${call.codec_audio}`);
    }
    if (call.duration_sec > 0) {
      issues.push(`✓ 通话时长：${formatDuration(call.duration_sec)}`);
    }
  }

  return (
    <div className="mt-2 space-y-2">
      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">诊断结果</div>
      <div className="space-y-1">
        {issues.map((i, idx) => (
          <div key={idx} className={`text-xs ${i.startsWith("✓") ? "text-green-400" : "text-yellow-400"}`}>
            {i.startsWith("✓") ? i : `⚠ ${i}`}
          </div>
        ))}
      </div>
      {suggestions.length > 0 && (
        <>
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-2">建议操作</div>
          <div className="space-y-1">
            {suggestions.map((s, idx) => (
              <div key={idx} className="text-xs text-blue-400">→ {s}</div>
            ))}
          </div>
        </>
      )}
      {call.diagnosis && (
        <div className="text-xs text-gray-500 italic mt-1">{call.diagnosis}</div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function DiagnosticCenter() {
  const [filterNumber, setFilterNumber] = useState<string>("all");
  const [filterCaller, setFilterCaller] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = trpc.diagnostic.summary.useQuery(
    undefined,
    { refetchInterval: 30_000 }
  );

  const { data: callsData, isLoading: callsLoading, refetch: refetchCalls } = trpc.diagnostic.calls.useQuery(
    {
      limit: 100,
      test_number: filterNumber !== "all" ? filterNumber : undefined,
      caller: filterCaller || undefined,
    },
    { refetchInterval: 30_000 }
  );

  const stats = summary?.stats;
  const recentCalls: DiagnosticCall[] = callsData?.data ?? summary?.recentCalls ?? [];

  // Build byNumber map
  const byNumberMap = useMemo(() => {
    const m: Record<string, { count: number; success: number; avg_duration: number }> = {};
    (summary?.byNumber ?? []).forEach(b => {
      m[b.test_number] = { count: b.count, success: Number(b.success), avg_duration: Number(b.avg_duration) };
    });
    return m;
  }, [summary?.byNumber]);

  const handleRefresh = () => {
    refetchSummary();
    refetchCalls();
  };

  return (
    <div className="min-h-screen bg-[#060a0f] text-gray-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-mono text-cyan-400 tracking-wider">
            SIP 诊断测试中心
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            拨打测试号码，系统自动分析连通性问题并生成诊断报告
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10"
        >
          刷新
        </Button>
      </div>

      {/* How to use */}
      <div className="bg-[#0d1117] border border-cyan-500/20 rounded-lg p-4">
        <div className="text-sm font-semibold text-cyan-400 mb-3">使用说明</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="text-xs text-gray-400 space-y-1">
            <p>1. 在任意 SIP 终端（Linphone、Zoiper、Polycom 等）上拨打以下号码</p>
            <p>2. 系统自动接听并执行对应测试</p>
            <p>3. 挂机后，测试结果将自动记录到下方历史列表</p>
            <p>4. 后台自动分析问题并给出建议</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(TEST_NUMBER_INFO).map(([num, info]) => (
              <div key={num} className="flex items-center gap-2 bg-[#060a0f] rounded p-2">
                <span className={`text-lg font-bold font-mono ${info.color}`}>{num}</span>
                <div>
                  <div className="text-xs font-semibold text-gray-200">{info.label}</div>
                  <div className="text-xs text-gray-600">{info.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      {summaryLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-[#0d1117] border border-cyan-500/20 rounded-lg p-4 animate-pulse h-20" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="总测试次数" value={stats?.total_tests ?? 0} color="text-cyan-400" />
          <StatCard
            label="成功率"
            value={stats?.total_tests ? `${Math.round((Number(stats.success_count) / stats.total_tests) * 100)}%` : "—"}
            sub={`成功 ${stats?.success_count ?? 0} / 失败 ${stats?.failed_count ?? 0}`}
            color="text-green-400"
          />
          <StatCard label="独立终端" value={stats?.unique_callers ?? 0} sub={`来自 ${stats?.unique_ips ?? 0} 个 IP`} color="text-yellow-400" />
          <StatCard
            label="平均通话时长"
            value={stats?.avg_duration ? formatDuration(Math.round(Number(stats.avg_duration))) : "—"}
            sub={stats?.last_test_time ? `最近：${formatTime(stats.last_test_time)}` : "尚无记录"}
            color="text-purple-400"
          />
        </div>
      )}

      {/* Test number cards */}
      <div>
        <div className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">测试号码状态</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(TEST_NUMBER_INFO).map(([num, info]) => (
            <TestNumberCard key={num} num={num} info={info} stats={byNumberMap[num]} />
          ))}
        </div>
      </div>

      {/* Codec distribution */}
      {summary?.codecStats && summary.codecStats.length > 0 && (
        <div>
          <div className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">编解码分布</div>
          <div className="flex flex-wrap gap-2">
            {summary.codecStats.map(c => (
              <div key={c.codec_audio} className="bg-[#0d1117] border border-cyan-500/20 rounded px-3 py-1.5 flex items-center gap-2">
                <span className="text-xs font-mono text-cyan-400">{c.codec_audio || "未知"}</span>
                <span className="text-xs text-gray-500">{c.count} 次</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent issues */}
      {summary?.recentIssues && summary.recentIssues.length > 0 && (
        <div>
          <div className="text-sm font-semibold text-red-400 mb-3 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse inline-block" />
            最近失败记录
          </div>
          <div className="space-y-2">
            {summary.recentIssues.map((issue: DiagnosticCall, idx: number) => (
              <div key={idx} className="bg-[#0d1117] border border-red-500/20 rounded-lg p-3 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-mono text-red-400">{issue.caller_number}</span>
                    <span className="text-xs text-gray-500">→</span>
                    <span className={`text-sm font-mono ${TEST_NUMBER_INFO[issue.test_number]?.color ?? "text-gray-400"}`}>{issue.test_number}</span>
                    <ResultBadge result={issue.test_result} />
                    <span className="text-xs text-gray-600">{formatTime(issue.created_at)}</span>
                  </div>
                  {issue.diagnosis && (
                    <div className="text-xs text-yellow-400 mt-1">⚠ {issue.diagnosis}</div>
                  )}
                  <div className="text-xs text-gray-600 mt-0.5">{issue.caller_ip} · {detectDeviceType(issue.caller_ua)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Call history table */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
            测试历史 {callsData?.total !== undefined && <span className="text-gray-600 normal-case">（共 {callsData.total} 条）</span>}
          </div>
          <div className="flex gap-2">
            <Select value={filterNumber} onValueChange={setFilterNumber}>
              <SelectTrigger className="w-32 h-8 text-xs bg-[#0d1117] border-cyan-500/20 text-gray-300">
                <SelectValue placeholder="全部号码" />
              </SelectTrigger>
              <SelectContent className="bg-[#0d1117] border-cyan-500/20">
                <SelectItem value="all">全部号码</SelectItem>
                {Object.entries(TEST_NUMBER_INFO).map(([num, info]) => (
                  <SelectItem key={num} value={num}>{num} - {info.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="搜索号码..."
              value={filterCaller}
              onChange={e => setFilterCaller(e.target.value)}
              className="w-32 h-8 text-xs bg-[#0d1117] border-cyan-500/20 text-gray-300 placeholder:text-gray-600"
            />
          </div>
        </div>

        {callsLoading && recentCalls.length === 0 ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-[#0d1117] border border-cyan-500/20 rounded-lg p-3 animate-pulse h-14" />
            ))}
          </div>
        ) : recentCalls.length === 0 ? (
          <div className="bg-[#0d1117] border border-cyan-500/20 rounded-lg p-8 text-center">
            <div className="text-4xl mb-3">📞</div>
            <div className="text-sm text-gray-500">尚无测试记录</div>
            <div className="text-xs text-gray-600 mt-1">拨打 9000-9003 开始第一次诊断测试</div>
          </div>
        ) : (
          <div className="space-y-2">
            {recentCalls.map((call: DiagnosticCall) => {
              const isExpanded = expandedId === call.id;
              const numInfo = TEST_NUMBER_INFO[call.test_number];
              return (
                <div
                  key={call.id}
                  className={`bg-[#0d1117] border rounded-lg transition-all ${
                    call.test_result === "success"
                      ? "border-cyan-500/20 hover:border-cyan-400/40"
                      : "border-red-500/20 hover:border-red-400/40"
                  }`}
                >
                  <div
                    className="p-3 cursor-pointer flex items-center gap-3"
                    onClick={() => setExpandedId(isExpanded ? null : call.id)}
                  >
                    {/* Test number badge */}
                    <div className={`w-12 text-center text-sm font-bold font-mono ${numInfo?.color ?? "text-gray-400"}`}>
                      {call.test_number}
                    </div>
                    {/* Caller info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-mono text-gray-200">{call.caller_number}</span>
                        <span className="text-xs text-gray-600">{call.caller_ip}</span>
                        <span className="text-xs text-gray-600">·</span>
                        <span className="text-xs text-gray-500">{detectDeviceType(call.caller_ua)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-xs text-gray-600">{formatTime(call.created_at)}</span>
                        {call.codec_audio && (
                          <span className="text-xs font-mono text-blue-400">{call.codec_audio}</span>
                        )}
                      </div>
                    </div>
                    {/* Duration */}
                    <div className="text-sm font-mono text-gray-400 w-16 text-right">
                      {formatDuration(call.duration_sec)}
                    </div>
                    {/* Result */}
                    <div className="w-16 text-right">
                      <ResultBadge result={call.test_result} />
                    </div>
                    {/* Expand indicator */}
                    <div className="text-gray-600 text-xs">{isExpanded ? "▲" : "▼"}</div>
                  </div>

                  {/* Expanded diagnosis panel */}
                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-cyan-500/10">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                        <div>
                          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">通话详情</div>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-gray-500">测试号码</span>
                              <span className={`font-mono ${numInfo?.color ?? "text-gray-400"}`}>{call.test_number} - {numInfo?.label}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">主叫号码</span>
                              <span className="font-mono text-gray-300">{call.caller_number}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">来源 IP</span>
                              <span className="font-mono text-gray-300">{call.caller_ip}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">终端类型</span>
                              <span className="text-gray-300">{detectDeviceType(call.caller_ua)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">User-Agent</span>
                              <span className="text-gray-500 truncate max-w-48">{call.caller_ua || "—"}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">音频编解码</span>
                              <span className="font-mono text-blue-400">{call.codec_audio || "未协商"}</span>
                            </div>
                            {call.codec_video && (
                              <div className="flex justify-between">
                                <span className="text-gray-500">视频编解码</span>
                                <span className="font-mono text-purple-400">{call.codec_video}</span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span className="text-gray-500">通话时长</span>
                              <span className="font-mono text-gray-300">{formatDuration(call.duration_sec)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">测试时间</span>
                              <span className="text-gray-300">{formatTime(call.created_at)}</span>
                            </div>
                          </div>
                        </div>
                        <DiagnosisPanel call={call} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
