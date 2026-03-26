/* ============================================================
   RecordingManagement — 录播管理 (Real API)
   ============================================================ */
import { useState, useEffect } from "react";
import { Video, Download, Trash2, Play, HardDrive, Clock, RefreshCw, Layers } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

function formatDuration(secs: number): string {
  if (!secs) return "00:00:00";
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}

function formatSize(bytes: number | null | undefined): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export default function RecordingManagement() {
  const utils = trpc.useUtils();
  const [filter, setFilter] = useState<'all' | 'recording' | 'completed' | 'failed'>('all');
  const [tick, setTick] = useState(0);

  const { data: recordings = [], isLoading } = trpc.recordings.list.useQuery({ limit: 100 }, { refetchInterval: 5000 });
  const { data: active = [] } = trpc.recordings.active.useQuery(undefined, { refetchInterval: 3000 });

  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const filtered = recordings.filter(r => filter === 'all' || r.status === filter);
  const totalSizeBytes = recordings.filter(r => r.status === 'completed').reduce((a, b) => a + (b.fileSizeBytes ?? 0), 0);
  const totalDuration = recordings.reduce((a, b) => a + (b.durationSec ?? 0), 0);

  const handleRefresh = () => {
    utils.recordings.list.invalidate();
    utils.recordings.active.invalidate();
    toast.success("录播数据已刷新");
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold" style={{ color: 'oklch(0.65 0.22 220)' }}>录播管理</div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            录制目录: /data/rec/ · 支持 MP4 封装 · H.264/H.265/AAC · 自动刷新 5s
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            {(['all', 'recording', 'completed', 'failed'] as const).map(f => (
              <button key={f} className={`cyber-btn text-[10px] py-1 px-2.5 ${filter === f ? '' : 'opacity-50'}`}
                onClick={() => setFilter(f)}>
                {f === 'all' ? '全部' : f === 'recording' ? '录制中' : f === 'completed' ? '已完成' : '失败'}
              </button>
            ))}
          </div>
          <button className="cyber-btn flex items-center gap-1.5 py-1 px-2 text-[10px]" onClick={handleRefresh}>
            <RefreshCw className="w-3 h-3" /> 刷新
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '录制中', value: active.length, color: 'oklch(0.62 0.24 25)', icon: Video },
          { label: '已完成', value: recordings.filter(r => r.status === 'completed').length, color: 'oklch(0.75 0.22 155)', icon: Play },
          { label: '存储占用', value: formatSize(totalSizeBytes), color: 'oklch(0.72 0.18 195)', icon: HardDrive },
          { label: '总时长', value: formatDuration(totalDuration), color: 'oklch(0.65 0.22 220)', icon: Clock },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="cyber-card p-3 flex items-center gap-3">
              <Icon className="w-5 h-5 flex-shrink-0" style={{ color: s.color }} />
              <div>
                <div className="section-label">{s.label}</div>
                <div className="font-orbitron text-lg font-bold" style={{ color: s.color }}>{s.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active recordings */}
      {active.length > 0 && (
        <div className="cyber-card p-4">
          <div className="section-label mb-3 flex items-center gap-2">
            <span className="status-dot online animate-pulse-dot" />
            录制中 ({active.length})
          </div>
          <div className="space-y-2">
            {active.map(rec => {
              const elapsed = rec.startedAt ? Math.floor((Date.now() - new Date(rec.startedAt).getTime()) / 1000) : 0;
              return (
                <div key={rec.id} className="p-3 rounded-sm flex items-center gap-4"
                  style={{ background: 'oklch(0.62 0.24 25 / 0.06)', border: '1px solid oklch(0.62 0.24 25 / 0.3)' }}>
                  <div className="flex-1 min-w-0">
                    <div className="font-orbitron text-xs font-bold mb-1" style={{ color: 'oklch(0.72 0.18 195)' }}>
                      {rec.filename}
                    </div>
                    <div className="flex items-center gap-4">
                      {rec.extension && (
                        <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
                          分机: {rec.extension}
                        </span>
                      )}
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
                        编码: {rec.codec ?? 'H264'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-orbitron text-sm font-bold" style={{ color: 'oklch(0.62 0.24 25)' }}>
                      {formatDuration(elapsed + tick * 0)}
                    </div>
                    <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
                      {new Date(rec.startedAt).toLocaleTimeString('zh-CN')} 开始
                    </div>
                  </div>
                  <span className="cyber-tag cyber-tag-red animate-pulse">● REC</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* File list */}
      {isLoading ? (
        <div className="cyber-card p-8 text-center">
          <p className="font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>加载录播数据...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="cyber-card p-8 text-center">
          <Layers className="w-8 h-8 mx-auto mb-3" style={{ color: 'oklch(0.35 0.02 220)' }} />
          <p className="font-mono-code text-[10px]" style={{ color: 'oklch(0.40 0.02 220)' }}>
            {recordings.length === 0 ? '暂无录播记录' : '当前过滤条件下无录播记录'}
          </p>
        </div>
      ) : (
        <div className="cyber-card p-4">
          <div className="section-label mb-3">录播文件列表 ({filtered.length})</div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.15)' }}>
                  {['文件名', '分机', '编码', '时长', '大小', '状态', '开始时间', '操作'].map(h => (
                    <th key={h} className="section-label text-left py-2 px-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(rec => (
                  <tr key={rec.id} className="transition-colors"
                    style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.06)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'oklch(0.65 0.22 220 / 0.04)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td className="py-2 px-3">
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.72 0.18 195)' }}>
                        {rec.filename}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.65 0.015 220)' }}>
                        {rec.extension ?? '-'}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <span className="cyber-tag">{rec.codec ?? 'H264'}</span>
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.65 0.015 220)' }}>
                        {rec.durationSec ? formatDuration(rec.durationSec) : '-'}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.65 0.015 220)' }}>
                        {formatSize(rec.fileSizeBytes)}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <span className={`cyber-tag ${
                        rec.status === 'recording' ? 'cyber-tag-red' :
                        rec.status === 'completed' ? 'cyber-tag-green' :
                        rec.status === 'failed' ? 'cyber-tag-orange' : ''
                      }`}>
                        {rec.status === 'recording' ? '录制中' : rec.status === 'completed' ? '已完成' : rec.status === 'failed' ? '失败' : '已删除'}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
                        {new Date(rec.startedAt).toLocaleString('zh-CN')}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1.5">
                        {rec.status === 'completed' && rec.storageUrl && (
                          <a href={rec.storageUrl} target="_blank" rel="noopener noreferrer"
                            className="cyber-btn py-0.5 px-2 text-[9px] flex items-center gap-1">
                            <Download className="w-2.5 h-2.5" /> 下载
                          </a>
                        )}
                        {rec.status === 'completed' && (
                          <button className="cyber-btn cyber-btn-danger py-0.5 px-2 text-[9px] flex items-center gap-1"
                            onClick={() => toast.info("删除功能需要确认")}>
                            <Trash2 className="w-2.5 h-2.5" /> 删除
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
