import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Phone, PhoneMissed, PhoneCall, Clock, RefreshCw, Search } from "lucide-react";

interface CallRecord {
  id: number;
  callid: string;
  method: string;
  sip_code: string;
  sip_reason: string;
  time: string;
  src_user: string;
  src_domain: string;
  src_ip: string;
  dst_user: string;
  dst_domain: string;
  start_time?: string | null;
  end_time?: string | null;
  duration?: number | null;
}

interface MissedCall {
  id: number;
  callid: string;
  sip_code: string;
  sip_reason: string;
  time: string;
  src_user: string;
  src_ip: string;
  dst_user: string;
}

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return "—";
  const s = Math.round(seconds);
  if (s < 60) return `${s}秒`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return `${m}分${rem}秒`;
  const h = Math.floor(m / 60);
  return `${h}时${m % 60}分${rem}秒`;
}

function formatTime(t: string): string {
  if (!t) return "—";
  try {
    return new Date(t).toLocaleString("zh-CN", { hour12: false });
  } catch {
    return t;
  }
}

function CallStatusBadge({ code }: { code: string }) {
  if (code === "200") return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">已接通</Badge>;
  if (code === "486" || code === "603") return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">拒接</Badge>;
  if (code === "408") return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">超时</Badge>;
  if (code === "404") return <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">未找到</Badge>;
  if (code === "487") return <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30">已取消</Badge>;
  return <Badge variant="outline">{code}</Badge>;
}

export default function CallRecords() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");

  const { data: callData, isLoading: callsLoading, refetch: refetchCalls } =
    trpc.calls.list.useQuery({ limit: 200, offset: 0 }, { refetchInterval: 30000 });

  const { data: missedData, isLoading: missedLoading, refetch: refetchMissed } =
    trpc.calls.missed.useQuery(undefined, { refetchInterval: 30000 });

  const records: CallRecord[] = callData?.records ?? [];
  const missed: MissedCall[] = missedData ?? [];

  const filteredRecords = records.filter(r =>
    !search || r.src_user.includes(search) || r.dst_user.includes(search) || r.callid.includes(search)
  );
  const filteredMissed = missed.filter(r =>
    !search || r.src_user.includes(search) || r.dst_user.includes(search)
  );

  const answeredCount = records.filter(r => r.sip_code === "200").length;
  const totalDuration = records.reduce((sum, r) => sum + (r.duration ?? 0), 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Phone className="w-6 h-6 text-cyan-400" />
            通话记录
          </h1>
          <p className="text-muted-foreground text-sm mt-1">来自 Kamailio acc 表的真实通话数据</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { refetchCalls(); refetchMissed(); }}
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          刷新
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-cyan-500/10 rounded-lg">
                <PhoneCall className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">总通话</p>
                <p className="text-2xl font-bold text-foreground">{callData?.total ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <Phone className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">已接通</p>
                <p className="text-2xl font-bold text-foreground">{answeredCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <PhoneMissed className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">未接来电</p>
                <p className="text-2xl font-bold text-foreground">{missed.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-violet-500/10 rounded-lg">
                <Clock className="w-5 h-5 text-violet-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">总通话时长</p>
                <p className="text-xl font-bold text-foreground">{formatDuration(totalDuration)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="搜索分机号或 Call-ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9 bg-card/50 border-border/50"
        />
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-card/50">
          <TabsTrigger value="all" className="gap-2">
            <Phone className="w-4 h-4" />
            全部通话 ({filteredRecords.length})
          </TabsTrigger>
          <TabsTrigger value="missed" className="gap-2">
            <PhoneMissed className="w-4 h-4" />
            未接来电 ({filteredMissed.length})
          </TabsTrigger>
        </TabsList>

        {/* All Calls */}
        <TabsContent value="all">
          <Card className="bg-card/50 border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">通话记录</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {callsLoading ? (
                <div className="flex items-center justify-center h-32 text-muted-foreground">加载中...</div>
              ) : filteredRecords.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground gap-2">
                  <Phone className="w-8 h-8 opacity-30" />
                  <p className="text-sm">暂无通话记录</p>
                  <p className="text-xs opacity-60">通话发生后将自动记录到 Kamailio acc 表</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/50 hover:bg-transparent">
                        <TableHead className="text-muted-foreground">主叫</TableHead>
                        <TableHead className="text-muted-foreground">被叫</TableHead>
                        <TableHead className="text-muted-foreground">状态</TableHead>
                        <TableHead className="text-muted-foreground">通话时长</TableHead>
                        <TableHead className="text-muted-foreground">时间</TableHead>
                        <TableHead className="text-muted-foreground">来源 IP</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRecords.map(r => (
                        <TableRow key={r.id} className="border-border/30 hover:bg-card/80">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-cyan-500/20 flex items-center justify-center text-xs text-cyan-400 font-mono font-bold">
                                {r.src_user.slice(0, 2)}
                              </div>
                              <span className="font-mono text-sm">{r.src_user || "—"}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-violet-500/20 flex items-center justify-center text-xs text-violet-400 font-mono font-bold">
                                {r.dst_user.slice(0, 2)}
                              </div>
                              <span className="font-mono text-sm">{r.dst_user || "—"}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <CallStatusBadge code={r.sip_code} />
                          </TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">
                            {formatDuration(r.duration)}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatTime(r.time)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {r.src_ip || "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Missed Calls */}
        <TabsContent value="missed">
          <Card className="bg-card/50 border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">未接来电</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {missedLoading ? (
                <div className="flex items-center justify-center h-32 text-muted-foreground">加载中...</div>
              ) : filteredMissed.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground gap-2">
                  <PhoneMissed className="w-8 h-8 opacity-30" />
                  <p className="text-sm">暂无未接来电</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/50 hover:bg-transparent">
                        <TableHead className="text-muted-foreground">主叫</TableHead>
                        <TableHead className="text-muted-foreground">被叫</TableHead>
                        <TableHead className="text-muted-foreground">原因</TableHead>
                        <TableHead className="text-muted-foreground">时间</TableHead>
                        <TableHead className="text-muted-foreground">来源 IP</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredMissed.map(r => (
                        <TableRow key={r.id} className="border-border/30 hover:bg-card/80">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-red-500/20 flex items-center justify-center text-xs text-red-400 font-mono font-bold">
                                {r.src_user.slice(0, 2)}
                              </div>
                              <span className="font-mono text-sm">{r.src_user || "—"}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="font-mono text-sm">{r.dst_user || "—"}</span>
                          </TableCell>
                          <TableCell>
                            <CallStatusBadge code={r.sip_code} />
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatTime(r.time)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {r.src_ip || "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
