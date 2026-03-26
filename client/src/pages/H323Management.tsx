/* ============================================================
   H323Management — H.323 网守管理
   Design: Cyberpunk Holographic Blueprint
   Sections: GK配置 | 别名注册 | MCU对接 | 混合注册状态
   Features: 批量导入(CSV/JSON) + 批量导出(CSV/JSON)
   ============================================================ */
import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import {
  Server, Radio, Monitor, Network, Plus, Edit2, Trash2,
  RefreshCw, CheckCircle, XCircle, AlertTriangle, ArrowRight,
  Phone, Video, Layers, Settings, Activity, Clock,
  Upload, Download, FileText, FileJson, X, ChevronDown,
  AlertCircle, CheckSquare, Square, Loader2
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

// ── Types ──
interface GKConfig {
  id: string;
  name: string;
  ip: string;
  port: number;
  rasPort: number;
  h225Port: number;
  enabled: boolean;
  authMode: 'none' | 'password' | 'certificate';
  password?: string;
  ttl: number;
  status: 'registered' | 'unregistered' | 'error';
  lastHeartbeat: string;
  registeredEndpoints: number;
}

interface H323Endpoint {
  id: string;
  alias: string;
  aliasType: 'e164' | 'h323id' | 'url';
  ip: string;
  port: number;
  gkId: string;
  status: 'registered' | 'unregistered' | 'busy' | 'error';
  lastHeartbeat: string;
  callCount: number;
  codec: string[];
  bandwidth: number;
  sipLinked?: string;
}

interface MCUConfig {
  id: string;
  name: string;
  ip: string;
  h225Port: number;
  rasPort: number;
  type: 'hardware' | 'software';
  vendor: string;
  status: 'online' | 'offline' | 'error';
  maxConferences: number;
  activeConferences: number;
  gkId: string;
}

// Import preview row with validation state
interface ImportRow {
  index: number;
  data: Partial<H323Endpoint>;
  errors: string[];
  valid: boolean;
  selected: boolean;
}

// ── Mock Data ──
const initialGKConfigs: GKConfig[] = [
  {
    id: 'gk1', name: '主网守 (Primary GK)', ip: '192.168.1.10', port: 1720,
    rasPort: 1719, h225Port: 1720, enabled: true, authMode: 'password',
    password: 'gk@secure', ttl: 60, status: 'registered',
    lastHeartbeat: '刚刚', registeredEndpoints: 4,
  },
  {
    id: 'gk2', name: '备用网守 (Backup GK)', ip: '192.168.1.11', port: 1720,
    rasPort: 1719, h225Port: 1720, enabled: false, authMode: 'none',
    ttl: 60, status: 'unregistered',
    lastHeartbeat: '未连接', registeredEndpoints: 0,
  },
];

const initialEndpoints: H323Endpoint[] = [
  { id: 'ep1', alias: '8001', aliasType: 'e164', ip: '192.168.1.101', port: 1720, gkId: 'gk1', status: 'registered', lastHeartbeat: '5s前', callCount: 47, codec: ['H.264', 'G.711'], bandwidth: 2048, sipLinked: '1001' },
  { id: 'ep2', alias: '8002', aliasType: 'e164', ip: '192.168.1.102', port: 1720, gkId: 'gk1', status: 'busy', lastHeartbeat: '通话中', callCount: 32, codec: ['H.264', 'H.265', 'G.722'], bandwidth: 4096, sipLinked: '1002' },
  { id: 'ep3', alias: 'recorder@h323.local', aliasType: 'h323id', ip: '192.168.1.200', port: 1720, gkId: 'gk1', status: 'registered', lastHeartbeat: '2s前', callCount: 156, codec: ['H.264', 'H.265', 'AAC'], bandwidth: 8192 },
  { id: 'ep4', alias: '8003', aliasType: 'e164', ip: '192.168.1.103', port: 1720, gkId: 'gk1', status: 'unregistered', lastHeartbeat: '3分钟前', callCount: 12, codec: ['H.264', 'G.711'], bandwidth: 1024, sipLinked: '1003' },
  { id: 'ep5', alias: 'mcu@conference.local', aliasType: 'url', ip: '192.168.1.50', port: 1720, gkId: 'gk1', status: 'registered', lastHeartbeat: '1s前', callCount: 289, codec: ['H.264', 'H.265', 'G.722', 'AAC'], bandwidth: 16384 },
];

const initialMCUs: MCUConfig[] = [
  { id: 'mcu1', name: '主 MCU (Polycom RMX)', ip: '192.168.1.50', h225Port: 1720, rasPort: 1719, type: 'hardware', vendor: 'Polycom', status: 'online', maxConferences: 20, activeConferences: 3, gkId: 'gk1' },
  { id: 'mcu2', name: '软件 MCU (OpenMCU)', ip: '192.168.1.51', h225Port: 1720, rasPort: 1719, type: 'software', vendor: 'OpenMCU', status: 'offline', maxConferences: 10, activeConferences: 0, gkId: 'gk1' },
];

// ── Constants ──
const NEON_BLUE   = 'oklch(0.65 0.22 220)';
const NEON_CYAN   = 'oklch(0.72 0.18 195)';
const NEON_GREEN  = 'oklch(0.75 0.22 155)';
const NEON_ORANGE = 'oklch(0.72 0.19 55)';
const NEON_RED    = 'oklch(0.62 0.24 25)';
const NEON_PURPLE = 'oklch(0.58 0.26 290)';

const STATUS_CONFIG = {
  registered:   { label: '已注册', dot: 'online',    tag: 'cyber-tag-green' },
  unregistered: { label: '未注册', dot: 'offline',   tag: 'cyber-tag-blue' },
  busy:         { label: '通话中', dot: 'recording', tag: 'cyber-tag-red' },
  error:        { label: '错误',   dot: 'error',     tag: 'cyber-tag-orange' },
};

const ALIAS_TYPE_LABELS = { e164: 'E.164', h323id: 'H.323 ID', url: 'URL' };

// ── CSV Template ──
const CSV_HEADERS = ['alias', 'aliasType', 'ip', 'port', 'gkId', 'sipLinked', 'bandwidth', 'codec'];
const CSV_TEMPLATE = `alias,aliasType,ip,port,gkId,sipLinked,bandwidth,codec
8010,e164,192.168.1.110,1720,gk1,1010,2048,"H.264,G.711"
room-a@h323.local,h323id,192.168.1.111,1720,gk1,,4096,"H.264,H.265,G.722"
8011,e164,192.168.1.112,1720,gk1,1011,1024,"H.264,G.711"`;

// ── Validation ──
function validateRow(row: Record<string, string>, gkIds: string[]): { data: Partial<H323Endpoint>; errors: string[] } {
  const errors: string[] = [];

  const alias = row['alias']?.trim();
  if (!alias) errors.push('alias 不能为空');

  const aliasType = row['aliasType']?.trim() as H323Endpoint['aliasType'];
  if (!['e164', 'h323id', 'url'].includes(aliasType)) errors.push(`aliasType 无效 (需为 e164/h323id/url)`);

  const ip = row['ip']?.trim();
  if (!ip || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) errors.push('ip 格式无效');

  const port = Number(row['port'] || 1720);
  if (isNaN(port) || port < 1 || port > 65535) errors.push('port 范围无效 (1-65535)');

  const gkId = row['gkId']?.trim() || 'gk1';
  if (!gkIds.includes(gkId)) errors.push(`gkId "${gkId}" 不存在`);

  const bandwidth = Number(row['bandwidth'] || 1024);
  const codecRaw = row['codec']?.replace(/^"|"$/g, '').trim();
  const codec = codecRaw ? codecRaw.split(',').map(c => c.trim()).filter(Boolean) : ['H.264', 'G.711'];

  return {
    data: { alias, aliasType: aliasType || 'e164', ip, port, gkId, bandwidth, codec, sipLinked: row['sipLinked']?.trim() || undefined },
    errors,
  };
}

// ── Parse CSV ──
function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    // Handle quoted fields with commas
    const fields: string[] = [];
    let current = '';
    let inQuote = false;
    for (const ch of line) {
      if (ch === '"') { inQuote = !inQuote; }
      else if (ch === ',' && !inQuote) { fields.push(current); current = ''; }
      else { current += ch; }
    }
    fields.push(current);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = (fields[i] ?? '').trim(); });
    return row;
  });
}

// ── Download helper ──
function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Export functions ──
function exportCSV(endpoints: H323Endpoint[]) {
  const rows = endpoints.map(ep =>
    [ep.alias, ep.aliasType, ep.ip, ep.port, ep.gkId, ep.sipLinked ?? '', ep.bandwidth, `"${ep.codec.join(',')}"`].join(',')
  );
  const content = [CSV_HEADERS.join(','), ...rows].join('\n');
  downloadFile(content, `h323-endpoints-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
  toast.success(`已导出 ${endpoints.length} 条终端数据 (CSV)`);
}

function exportJSON(endpoints: H323Endpoint[]) {
  const data = endpoints.map(({ id: _id, status: _s, lastHeartbeat: _lh, callCount: _cc, ...rest }) => rest);
  downloadFile(JSON.stringify(data, null, 2), `h323-endpoints-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  toast.success(`已导出 ${endpoints.length} 条终端数据 (JSON)`);
}

// ── Main Component ──
export default function H323Management() {
  const [activeTab, setActiveTab] = useState<'gk' | 'endpoints' | 'mcu' | 'mixed'>('gk');
  const [gkConfigs, setGKConfigs] = useState<GKConfig[]>(initialGKConfigs);
  const [mcus, setMCUs] = useState<MCUConfig[]>(initialMCUs);

  // Real API: H.323 endpoints
  const { data: dbEndpoints, isLoading: epLoading, refetch: refetchEp } = trpc.h323.list.useQuery();
  const createEpMutation = trpc.h323.create.useMutation({ onSuccess: () => { refetchEp(); toast.success('终端已添加'); } });
  const deleteEpMutation = trpc.h323.delete.useMutation({ onSuccess: () => { refetchEp(); toast.success('终端已删除'); } });
  const bulkImportMutation = trpc.h323.bulkImport.useMutation({
    onSuccess: (r) => { refetchEp(); toast.success(`成功导入 ${r.imported} 条，失败 ${r.failed} 条`); },
  });

  // Map DB endpoints to local H323Endpoint shape for display
  const endpoints: H323Endpoint[] = (dbEndpoints ?? []).map(ep => ({
    id: String(ep.id),
    alias: ep.alias,
    aliasType: (ep.aliasType === 'email' ? 'h323id' : ep.aliasType) as H323Endpoint['aliasType'],
    ip: ep.ipAddress ?? '',
    port: ep.port ?? 1720,
    gkId: ep.gatekeeperId ?? 'gk1',
    status: ep.status === 'online' ? 'registered' : ep.status === 'error' ? 'error' : 'unregistered',
    lastHeartbeat: ep.registeredAt ? new Date(ep.registeredAt).toLocaleTimeString() : '-',
    callCount: 0,
    codec: ['H.264', 'G.711'],
    bandwidth: ep.bandwidth ?? 1024,
    sipLinked: ep.sipLinked ?? undefined,
  }));
  const [showAddEndpoint, setShowAddEndpoint] = useState(false);
  const [showAddGK, setShowAddGK] = useState(false);
  const [tick, setTick] = useState(0);

  // Import state
  const [showImport, setShowImport] = useState(false);
  const [importMode, setImportMode] = useState<'csv' | 'json'>('csv');
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importError, setImportError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Export dropdown
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const [epForm, setEpForm] = useState({ alias: '', aliasType: 'e164' as H323Endpoint['aliasType'], ip: '', port: '1720', gkId: 'gk1', sipLinked: '' });
  const [gkForm, setGKForm] = useState({ name: '', ip: '', port: '1720', rasPort: '1719', authMode: 'none' as GKConfig['authMode'], password: '', ttl: '60' });

  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 3000);
    return () => clearInterval(t);
  }, []);

  // Close export dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const registeredCount = endpoints.filter(e => e.status !== 'unregistered').length;
  const activeGKs = gkConfigs.filter(g => g.status === 'registered').length;
  const gkIds = gkConfigs.map(g => g.id);

  const handleAddEndpoint = () => {
    if (!epForm.alias || !epForm.ip) { toast.error('请填写别名和 IP 地址'); return; }
    createEpMutation.mutate({
      alias: epForm.alias,
      aliasType: epForm.aliasType,
      ipAddress: epForm.ip,
      port: Number(epForm.port),
      gatekeeperId: epForm.gkId,
      sipLinked: epForm.sipLinked || undefined,
      bandwidth: 1024,
      enabled: true,
    });
    setShowAddEndpoint(false);
    setEpForm({ alias: '', aliasType: 'e164', ip: '', port: '1720', gkId: 'gk1', sipLinked: '' });
  };

  const handleToggleGK = (id: string) => {
    setGKConfigs((prev: GKConfig[]) => prev.map((g: GKConfig) => g.id === id ? {
      ...g, enabled: !g.enabled,
      status: !g.enabled ? 'registered' : 'unregistered',
    } : g));
    toast.success('网守状态已更新');
  };

  // ── Import handlers ──
  const processFile = (file: File) => {
    setImportError('');
    const reader = new FileReader();
    const isJSON = file.name.endsWith('.json');
    setImportMode(isJSON ? 'json' : 'csv');

    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        let rawRows: Record<string, string>[] = [];
        if (isJSON) {
          const parsed = JSON.parse(text);
          if (!Array.isArray(parsed)) { setImportError('JSON 文件必须为数组格式'); return; }
          rawRows = parsed.map((item: Record<string, unknown>) => {
            const row: Record<string, string> = {};
            Object.entries(item).forEach(([k, v]) => { row[k] = String(v ?? ''); });
            return row;
          });
        } else {
          rawRows = parseCSV(text);
          if (rawRows.length === 0) { setImportError('CSV 文件格式错误或无数据行'); return; }
        }

        const rows: ImportRow[] = rawRows.map((raw, index) => {
          const { data, errors } = validateRow(raw, gkIds);
          return { index, data, errors, valid: errors.length === 0, selected: errors.length === 0 };
        });
        setImportRows(rows);
      } catch (err) {
        setImportError(`文件解析失败: ${err instanceof Error ? err.message : '未知错误'}`);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const toggleRowSelect = (index: number) => {
    setImportRows(rows => rows.map(r => r.index === index ? { ...r, selected: !r.selected } : r));
  };

  const toggleAllValid = () => {
    const allValidSelected = importRows.filter(r => r.valid).every(r => r.selected);
    setImportRows(rows => rows.map(r => r.valid ? { ...r, selected: !allValidSelected } : r));
  };

  const handleConfirmImport = () => {
    const toImport = importRows.filter(r => r.selected && r.valid);
    if (toImport.length === 0) { toast.error('没有可导入的有效数据'); return; }

    const payload = toImport.map(r => ({
      alias: r.data.alias!,
      aliasType: (r.data.aliasType || 'e164') as 'e164' | 'h323id' | 'email' | 'url',
      ipAddress: r.data.ip,
      port: r.data.port || 1720,
      gatekeeperId: r.data.gkId || 'gk1',
      sipLinked: r.data.sipLinked,
      bandwidth: r.data.bandwidth || 1024,
      enabled: true,
    }));

    bulkImportMutation.mutate(payload);
    setShowImport(false);
    setImportRows([]);
    setImportError('');
    // success toast is handled by bulkImportMutation.onSuccess
  };

  const downloadTemplate = () => {
    downloadFile(CSV_TEMPLATE, 'h323-endpoints-template.csv', 'text/csv;charset=utf-8;');
    toast.info('CSV 模板已下载');
  };

  const validCount = importRows.filter(r => r.valid).length;
  const errorCount = importRows.filter(r => !r.valid).length;
  const selectedCount = importRows.filter(r => r.selected).length;

  const TABS = [
    { key: 'gk',        label: 'GK 网守配置',    icon: Server },
    { key: 'endpoints', label: 'H.323 终端',      icon: Monitor },
    { key: 'mcu',       label: 'MCU 对接',        icon: Layers },
    { key: 'mixed',     label: '混合注册状态',    icon: Activity },
  ] as const;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold" style={{ color: NEON_BLUE }}>H.323 网守管理</div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            GK 网守 · H.323 别名注册 · MCU 对接 · SIP/H.323 混合注册
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="cyber-tag cyber-tag-green">{activeGKs} GK 在线</span>
          <span className="cyber-tag cyber-tag-blue">{registeredCount} 终端已注册</span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'GK 网守', value: gkConfigs.length, active: activeGKs, color: NEON_BLUE, icon: Server },
          { label: 'H.323 终端', value: endpoints.length, active: registeredCount, color: NEON_CYAN, icon: Monitor },
          { label: 'MCU 服务器', value: mcus.length, active: mcus.filter(m => m.status === 'online').length, color: NEON_PURPLE, icon: Layers },
          { label: '活跃会议', value: mcus.reduce((a, b) => a + b.activeConferences, 0), active: null, color: NEON_ORANGE, icon: Video },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="cyber-card p-3">
              <div className="flex items-center justify-between mb-1">
                <div className="section-label">{s.label}</div>
                <Icon className="w-3.5 h-3.5" style={{ color: s.color }} />
              </div>
              <div className="font-orbitron text-xl font-bold" style={{ color: s.color }}>{s.value}</div>
              {s.active !== null && (
                <div className="font-mono-code text-[9px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
                  {s.active} 在线 / {s.value} 总计
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-sm" style={{ background: 'oklch(0.10 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.15)' }}>
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button key={tab.key}
              className="flex items-center gap-2 px-3 py-1.5 rounded-sm transition-all font-mono-code text-[11px] flex-1 justify-center"
              style={{
                background: activeTab === tab.key ? 'oklch(0.65 0.22 220 / 0.15)' : 'transparent',
                color: activeTab === tab.key ? NEON_BLUE : 'oklch(0.50 0.02 220)',
                border: activeTab === tab.key ? '1px solid oklch(0.65 0.22 220 / 0.35)' : '1px solid transparent',
              }}
              onClick={() => setActiveTab(tab.key)}>
              <Icon className="w-3 h-3" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Tab: GK 网守配置 ── */}
      {activeTab === 'gk' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="section-label">网守列表</div>
            <button className="cyber-btn flex items-center gap-1.5" onClick={() => setShowAddGK(s => !s)}>
              <Plus className="w-3 h-3" /> 添加网守
            </button>
          </div>

          {showAddGK && (
            <div className="cyber-card p-4">
              <div className="section-label mb-3">新增 GK 网守</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                {[
                  { label: '网守名称', key: 'name', placeholder: '如 Primary GK' },
                  { label: 'GK IP 地址', key: 'ip', placeholder: '192.168.1.10' },
                  { label: 'H.225 端口', key: 'port', placeholder: '1720' },
                  { label: 'RAS 端口', key: 'rasPort', placeholder: '1719' },
                  { label: '注册有效期(s)', key: 'ttl', placeholder: '60' },
                ].map(f => (
                  <div key={f.key}>
                    <div className="font-mono-code text-[10px] mb-1" style={{ color: 'oklch(0.55 0.02 220)' }}>{f.label}</div>
                    <input className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                      style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)', outline: 'none' }}
                      placeholder={f.placeholder}
                      value={(gkForm as Record<string, string>)[f.key]}
                      onChange={e => setGKForm(p => ({ ...p, [f.key]: e.target.value }))} />
                  </div>
                ))}
                <div>
                  <div className="font-mono-code text-[10px] mb-1" style={{ color: 'oklch(0.55 0.02 220)' }}>认证方式</div>
                  <select className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                    style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)' }}
                    value={gkForm.authMode}
                    onChange={e => setGKForm(p => ({ ...p, authMode: e.target.value as GKConfig['authMode'] }))}>
                    <option value="none">无认证</option>
                    <option value="password">密码认证</option>
                    <option value="certificate">证书认证</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="cyber-btn cyber-btn-success" onClick={() => {
                  if (!gkForm.name || !gkForm.ip) { toast.error('请填写网守名称和 IP'); return; }
                  const newGK: GKConfig = {
                    id: `gk-${Date.now()}`, name: gkForm.name, ip: gkForm.ip,
                    port: Number(gkForm.port) || 1720, rasPort: Number(gkForm.rasPort) || 1719,
                    h225Port: Number(gkForm.port) || 1720, enabled: false,
                    authMode: gkForm.authMode, password: gkForm.password,
                    ttl: Number(gkForm.ttl) || 60, status: 'unregistered',
                    lastHeartbeat: '-', registeredEndpoints: 0,
                  };
                  setGKConfigs(prev => [...prev, newGK]);
                  setShowAddGK(false);
                  setGKForm({ name: '', ip: '', port: '1720', rasPort: '1719', authMode: 'none', password: '', ttl: '60' });
                  toast.success(`网守 ${gkForm.name} 已添加`);
                }}>确认添加</button>
                <button className="cyber-btn cyber-btn-danger" onClick={() => setShowAddGK(false)}>取消</button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {gkConfigs.map(gk => (
              <div key={gk.id} className="cyber-card p-4"
                style={{ border: `1px solid ${gk.status === 'registered' ? 'oklch(0.75 0.22 155 / 0.3)' : 'oklch(0.65 0.22 220 / 0.15)'}` }}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 flex items-center justify-center rounded-sm flex-shrink-0"
                      style={{ background: gk.status === 'registered' ? 'oklch(0.75 0.22 155 / 0.12)' : 'oklch(0.65 0.22 220 / 0.08)', border: `1px solid ${gk.status === 'registered' ? 'oklch(0.75 0.22 155 / 0.4)' : 'oklch(0.65 0.22 220 / 0.2)'}` }}>
                      <Server className="w-4 h-4" style={{ color: gk.status === 'registered' ? NEON_GREEN : 'oklch(0.45 0.02 220)' }} />
                    </div>
                    <div>
                      <div className="font-orbitron text-xs font-bold" style={{ color: gk.status === 'registered' ? NEON_GREEN : 'oklch(0.65 0.015 220)' }}>
                        {gk.name}
                      </div>
                      <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.55 0.02 220)' }}>
                        {gk.ip} · H.225:{gk.h225Port} · RAS:{gk.rasPort}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`cyber-tag ${STATUS_CONFIG[gk.status].tag}`}>
                      <span className={`status-dot ${STATUS_CONFIG[gk.status].dot}`} style={{ width: 6, height: 6 }} />
                      {STATUS_CONFIG[gk.status].label}
                    </span>
                    <button className={`cyber-btn py-1 px-2.5 text-[10px] ${gk.enabled ? 'cyber-btn-danger' : 'cyber-btn-success'}`}
                      onClick={() => handleToggleGK(gk.id)}>
                      {gk.enabled ? '停用' : '启用'}
                    </button>
                    <button className="cyber-btn py-1 px-2.5 text-[10px] flex items-center gap-1"
                      onClick={() => toast.info(`刷新网守 ${gk.name}`)}>
                      <RefreshCw className="w-2.5 h-2.5" /> 刷新
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { label: '认证方式', value: gk.authMode === 'none' ? '无认证' : gk.authMode === 'password' ? '密码认证' : '证书认证' },
                    { label: '注册有效期', value: `${gk.ttl}s` },
                    { label: '最后心跳', value: gk.lastHeartbeat },
                    { label: '已注册终端', value: `${gk.registeredEndpoints} 个` },
                    { label: '状态', value: gk.enabled ? '已启用' : '已禁用' },
                  ].map(item => (
                    <div key={item.label} className="p-2 rounded-sm"
                      style={{ background: 'oklch(0.12 0.025 240 / 0.5)', border: '1px solid oklch(0.65 0.22 220 / 0.1)' }}>
                      <div className="section-label">{item.label}</div>
                      <div className="font-mono-code text-xs mt-0.5" style={{ color: NEON_CYAN }}>{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Tab: H.323 终端 ── */}
      {activeTab === 'endpoints' && (
        <div className="space-y-3">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="section-label">H.323 终端列表 ({endpoints.length})</div>
            <div className="flex items-center gap-2">
              {/* Import button */}
              <button
                className="cyber-btn flex items-center gap-1.5"
                style={{ color: NEON_CYAN, borderColor: 'oklch(0.72 0.18 195 / 0.4)', background: 'oklch(0.72 0.18 195 / 0.06)' }}
                onClick={() => { setShowImport(true); setImportRows([]); setImportError(''); }}>
                <Upload className="w-3 h-3" /> 批量导入
              </button>

              {/* Export dropdown */}
              <div className="relative" ref={exportRef}>
                <button
                  className="cyber-btn flex items-center gap-1.5"
                  style={{ color: NEON_GREEN, borderColor: 'oklch(0.75 0.22 155 / 0.4)', background: 'oklch(0.75 0.22 155 / 0.06)' }}
                  onClick={() => setShowExportMenu(v => !v)}>
                  <Download className="w-3 h-3" /> 导出 <ChevronDown className="w-2.5 h-2.5" />
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 top-full mt-1 z-30 rounded-sm overflow-hidden"
                    style={{ background: 'oklch(0.10 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', minWidth: 160 }}>
                    <button
                      className="w-full flex items-center gap-2 px-3 py-2 font-mono-code text-[11px] transition-colors hover:bg-white/5"
                      style={{ color: NEON_GREEN }}
                      onClick={() => { exportCSV(endpoints); setShowExportMenu(false); }}>
                      <FileText className="w-3 h-3" /> 导出为 CSV
                    </button>
                    <div style={{ height: 1, background: 'oklch(0.65 0.22 220 / 0.1)' }} />
                    <button
                      className="w-full flex items-center gap-2 px-3 py-2 font-mono-code text-[11px] transition-colors hover:bg-white/5"
                      style={{ color: NEON_CYAN }}
                      onClick={() => { exportJSON(endpoints); setShowExportMenu(false); }}>
                      <FileJson className="w-3 h-3" /> 导出为 JSON
                    </button>
                    <div style={{ height: 1, background: 'oklch(0.65 0.22 220 / 0.1)' }} />
                    <button
                      className="w-full flex items-center gap-2 px-3 py-2 font-mono-code text-[11px] transition-colors hover:bg-white/5"
                      style={{ color: 'oklch(0.55 0.02 220)' }}
                      onClick={() => { downloadTemplate(); setShowExportMenu(false); }}>
                      <Download className="w-3 h-3" /> 下载 CSV 模板
                    </button>
                  </div>
                )}
              </div>

              {/* Add single */}
              <button className="cyber-btn flex items-center gap-1.5" onClick={() => setShowAddEndpoint(s => !s)}>
                <Plus className="w-3 h-3" /> 添加终端
              </button>
            </div>
          </div>

          {/* ── Import Panel ── */}
          {showImport && (
            <div className="cyber-card p-4 space-y-4 animate-slide-in"
              style={{ border: '1px solid oklch(0.72 0.18 195 / 0.4)' }}>
              <div className="flex items-center justify-between">
                <div className="font-orbitron text-xs font-bold" style={{ color: NEON_CYAN }}>
                  批量导入 H.323 终端
                </div>
                <button onClick={() => { setShowImport(false); setImportRows([]); setImportError(''); }}
                  className="p-1 rounded-sm hover:bg-white/5 transition-colors">
                  <X className="w-3.5 h-3.5" style={{ color: 'oklch(0.55 0.02 220)' }} />
                </button>
              </div>

              {/* Format info */}
              <div className="p-3 rounded-sm"
                style={{ background: 'oklch(0.65 0.22 220 / 0.05)', border: '1px solid oklch(0.65 0.22 220 / 0.15)' }}>
                <div className="font-mono-code text-[10px] mb-2" style={{ color: NEON_BLUE }}>支持格式说明</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <div className="font-mono-code text-[9px] mb-1" style={{ color: 'oklch(0.55 0.02 220)' }}>CSV 格式 (推荐)</div>
                    <div className="font-mono-code text-[9px] p-2 rounded-sm" style={{ background: 'oklch(0.08 0.02 240)', color: NEON_GREEN, lineHeight: 1.6 }}>
                      alias,aliasType,ip,port,gkId,sipLinked,bandwidth,codec<br/>
                      8010,e164,192.168.1.110,1720,gk1,1010,2048,"H.264,G.711"
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-code text-[9px] mb-1" style={{ color: 'oklch(0.55 0.02 220)' }}>JSON 格式</div>
                    <div className="font-mono-code text-[9px] p-2 rounded-sm" style={{ background: 'oklch(0.08 0.02 240)', color: NEON_CYAN, lineHeight: 1.6 }}>
                      {'[{"alias":"8010","aliasType":"e164",'}<br/>
                      {'"ip":"192.168.1.110","port":1720,...}]'}
                    </div>
                  </div>
                </div>
                <button
                  className="mt-2 flex items-center gap-1.5 font-mono-code text-[10px] transition-colors hover:opacity-80"
                  style={{ color: NEON_ORANGE }}
                  onClick={downloadTemplate}>
                  <Download className="w-3 h-3" /> 下载 CSV 模板文件
                </button>
              </div>

              {/* Drop zone */}
              <div
                className="relative flex flex-col items-center justify-center gap-3 rounded-sm transition-all cursor-pointer"
                style={{
                  minHeight: 120,
                  border: `2px dashed ${isDragging ? NEON_CYAN : 'oklch(0.65 0.22 220 / 0.3)'}`,
                  background: isDragging ? 'oklch(0.72 0.18 195 / 0.05)' : 'oklch(0.65 0.22 220 / 0.03)',
                }}
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}>
                <input ref={fileInputRef} type="file" accept=".csv,.json" className="hidden" onChange={handleFileSelect} />
                <Upload className="w-6 h-6" style={{ color: isDragging ? NEON_CYAN : 'oklch(0.45 0.02 220)' }} />
                <div className="text-center">
                  <div className="font-mono-code text-xs" style={{ color: isDragging ? NEON_CYAN : 'oklch(0.55 0.02 220)' }}>
                    拖拽文件到此处，或点击选择文件
                  </div>
                  <div className="font-mono-code text-[9px] mt-1" style={{ color: 'oklch(0.40 0.02 220)' }}>
                    支持 .csv 和 .json 格式
                  </div>
                </div>
              </div>

              {/* Parse error */}
              {importError && (
                <div className="flex items-center gap-2 p-2.5 rounded-sm"
                  style={{ background: 'oklch(0.62 0.24 25 / 0.08)', border: '1px solid oklch(0.62 0.24 25 / 0.3)' }}>
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: NEON_RED }} />
                  <span className="font-mono-code text-[10px]" style={{ color: NEON_RED }}>{importError}</span>
                </div>
              )}

              {/* Preview table */}
              {importRows.length > 0 && (
                <div className="space-y-3">
                  {/* Summary bar */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>
                        共 {importRows.length} 条
                      </span>
                      <span className="cyber-tag cyber-tag-green">{validCount} 有效</span>
                      {errorCount > 0 && <span className="cyber-tag cyber-tag-red">{errorCount} 错误</span>}
                      <span className="cyber-tag cyber-tag-blue">{selectedCount} 已选</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="flex items-center gap-1.5 font-mono-code text-[10px] transition-colors hover:opacity-80"
                        style={{ color: NEON_BLUE }}
                        onClick={toggleAllValid}>
                        <CheckSquare className="w-3 h-3" />
                        {importRows.filter(r => r.valid).every(r => r.selected) ? '取消全选有效' : '全选有效行'}
                      </button>
                    </div>
                  </div>

                  {/* Preview rows */}
                  <div className="rounded-sm overflow-hidden" style={{ border: '1px solid oklch(0.65 0.22 220 / 0.2)', maxHeight: 300, overflowY: 'auto' }}>
                    <table className="w-full">
                      <thead className="sticky top-0" style={{ background: 'oklch(0.12 0.025 240)', zIndex: 1 }}>
                        <tr style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.2)' }}>
                          {['选择', '#', '别名', '类型', 'IP 地址', '端口', 'GK', 'SIP关联', '带宽', '状态'].map(h => (
                            <th key={h} className="px-2.5 py-2 text-left section-label whitespace-nowrap text-[9px]">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {importRows.map(row => (
                          <tr key={row.index}
                            style={{
                              borderBottom: '1px solid oklch(0.65 0.22 220 / 0.06)',
                              background: !row.valid ? 'oklch(0.62 0.24 25 / 0.04)' : row.selected ? 'oklch(0.65 0.22 220 / 0.04)' : 'transparent',
                            }}>
                            <td className="px-2.5 py-1.5">
                              <button
                                disabled={!row.valid}
                                onClick={() => toggleRowSelect(row.index)}
                                className="disabled:opacity-30">
                                {row.selected && row.valid
                                  ? <CheckSquare className="w-3.5 h-3.5" style={{ color: NEON_CYAN }} />
                                  : <Square className="w-3.5 h-3.5" style={{ color: 'oklch(0.40 0.02 220)' }} />
                                }
                              </button>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>{row.index + 1}</span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span className="font-orbitron text-[10px] font-bold" style={{ color: row.valid ? NEON_BLUE : NEON_RED }}>
                                {row.data.alias || '—'}
                              </span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span className="cyber-tag cyber-tag-purple text-[8px]">{ALIAS_TYPE_LABELS[row.data.aliasType || 'e164']}</span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.60 0.015 220)' }}>{row.data.ip || '—'}</span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.55 0.02 220)' }}>{row.data.port || 1720}</span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.55 0.02 220)' }}>{row.data.gkId || '—'}</span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              {row.data.sipLinked
                                ? <span className="cyber-tag cyber-tag-cyan text-[8px]">SIP {row.data.sipLinked}</span>
                                : <span style={{ color: 'oklch(0.35 0.02 220)', fontSize: '9px' }}>—</span>
                              }
                            </td>
                            <td className="px-2.5 py-1.5">
                              <span className="font-mono-code text-[9px]" style={{ color: NEON_CYAN }}>{row.data.bandwidth ?? 1024}k</span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              {row.valid ? (
                                <span className="flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" style={{ color: NEON_GREEN }} />
                                  <span className="font-mono-code text-[9px]" style={{ color: NEON_GREEN }}>有效</span>
                                </span>
                              ) : (
                                <div>
                                  <span className="flex items-center gap-1">
                                    <XCircle className="w-3 h-3" style={{ color: NEON_RED }} />
                                    <span className="font-mono-code text-[9px]" style={{ color: NEON_RED }}>错误</span>
                                  </span>
                                  <div className="mt-0.5">
                                    {row.errors.map((err, i) => (
                                      <div key={i} className="font-mono-code text-[8px]" style={{ color: 'oklch(0.62 0.24 25 / 0.8)' }}>· {err}</div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Confirm buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      className="cyber-btn cyber-btn-success flex items-center gap-1.5"
                      disabled={selectedCount === 0}
                      onClick={handleConfirmImport}
                      style={{ opacity: selectedCount === 0 ? 0.4 : 1 }}>
                      <CheckCircle className="w-3 h-3" />
                      确认导入 {selectedCount > 0 ? `(${selectedCount} 条)` : ''}
                    </button>
                    <button className="cyber-btn cyber-btn-danger flex items-center gap-1.5"
                      onClick={() => { setShowImport(false); setImportRows([]); setImportError(''); }}>
                      <X className="w-3 h-3" /> 取消
                    </button>
                    <span className="font-mono-code text-[9px] ml-2" style={{ color: 'oklch(0.45 0.02 220)' }}>
                      仅导入已选中的有效行
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Add single form */}
          {showAddEndpoint && (
            <div className="cyber-card p-4">
              <div className="section-label mb-3">新增 H.323 终端</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                {[
                  { label: 'H.323 别名', key: 'alias', placeholder: '如 8005 或 room@h323.local' },
                  { label: '终端 IP', key: 'ip', placeholder: '192.168.1.x' },
                  { label: 'H.225 端口', key: 'port', placeholder: '1720' },
                  { label: '关联 SIP 分机', key: 'sipLinked', placeholder: '如 1005 (可选)' },
                ].map(f => (
                  <div key={f.key}>
                    <div className="font-mono-code text-[10px] mb-1" style={{ color: 'oklch(0.55 0.02 220)' }}>{f.label}</div>
                    <input className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                      style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)', outline: 'none' }}
                      placeholder={f.placeholder}
                      value={(epForm as Record<string, string>)[f.key]}
                      onChange={e => setEpForm(p => ({ ...p, [f.key]: e.target.value }))} />
                  </div>
                ))}
                <div>
                  <div className="font-mono-code text-[10px] mb-1" style={{ color: 'oklch(0.55 0.02 220)' }}>别名类型</div>
                  <select className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                    style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)' }}
                    value={epForm.aliasType}
                    onChange={e => setEpForm(p => ({ ...p, aliasType: e.target.value as H323Endpoint['aliasType'] }))}>
                    <option value="e164">E.164 号码</option>
                    <option value="h323id">H.323 ID</option>
                    <option value="url">URL 别名</option>
                  </select>
                </div>
                <div>
                  <div className="font-mono-code text-[10px] mb-1" style={{ color: 'oklch(0.55 0.02 220)' }}>所属网守</div>
                  <select className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                    style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)' }}
                    value={epForm.gkId}
                    onChange={e => setEpForm(p => ({ ...p, gkId: e.target.value }))}>
                    {gkConfigs.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="cyber-btn cyber-btn-success" onClick={handleAddEndpoint}>确认添加</button>
                <button className="cyber-btn cyber-btn-danger" onClick={() => setShowAddEndpoint(false)}>取消</button>
              </div>
            </div>
          )}

          {/* Endpoints table */}
          <div className="cyber-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.2)', background: 'oklch(0.12 0.025 240 / 0.5)' }}>
                    {['H.323 别名', '别名类型', 'IP 地址', '所属 GK', '状态', '编解码', '带宽', '呼叫次数', '最后心跳', 'SIP 关联', '操作'].map(h => (
                      <th key={h} className="px-3 py-2.5 text-left section-label whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {endpoints.map((ep, i) => {
                    const st = STATUS_CONFIG[ep.status];
                    const gk = gkConfigs.find(g => g.id === ep.gkId);
                    return (
                      <tr key={ep.id}
                        style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.08)', background: i % 2 === 0 ? 'transparent' : 'oklch(0.65 0.22 220 / 0.02)' }}
                        className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-3 py-2.5">
                          <span className="font-orbitron text-xs font-bold" style={{ color: NEON_BLUE }}>{ep.alias}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="cyber-tag cyber-tag-purple">{ALIAS_TYPE_LABELS[ep.aliasType]}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.60 0.015 220)' }}>{ep.ip}:{ep.port}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>{gk?.name ?? '-'}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`status-dot ${st.dot}`} />
                            <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.65 0.015 220)' }}>{st.label}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex gap-1 flex-wrap">
                            {ep.codec.slice(0, 2).map(c => <span key={c} className="cyber-tag cyber-tag-blue">{c}</span>)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-orbitron text-[10px]" style={{ color: NEON_CYAN }}>{ep.bandwidth}k</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-orbitron text-xs font-bold" style={{ color: NEON_CYAN }}>{ep.callCount}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{ep.lastHeartbeat}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          {ep.sipLinked ? (
                            <span className="cyber-tag cyber-tag-cyan">SIP {ep.sipLinked}</span>
                          ) : (
                            <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.35 0.02 220)' }}>—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex gap-1">
                            <button className="cyber-btn py-0.5 px-2 text-[9px]" onClick={() => toast.info(`编辑终端 ${ep.alias}`)}>
                              <Edit2 className="w-2.5 h-2.5" />
                            </button>
                            <button className="cyber-btn cyber-btn-danger py-0.5 px-2 text-[9px]"
                              onClick={() => deleteEpMutation.mutate({ id: Number(ep.id) })}>
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab: MCU 对接 ── */}
      {activeTab === 'mcu' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="section-label">MCU 服务器列表</div>
            <button className="cyber-btn flex items-center gap-1.5" onClick={() => toast.info('添加 MCU 功能')}>
              <Plus className="w-3 h-3" /> 添加 MCU
            </button>
          </div>
          {mcus.map(mcu => (
            <div key={mcu.id} className="cyber-card p-4"
              style={{ border: `1px solid ${mcu.status === 'online' ? 'oklch(0.75 0.22 155 / 0.3)' : 'oklch(0.62 0.24 25 / 0.3)'}` }}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center rounded-sm"
                    style={{ background: mcu.status === 'online' ? 'oklch(0.75 0.22 155 / 0.12)' : 'oklch(0.62 0.24 25 / 0.08)', border: `1px solid ${mcu.status === 'online' ? 'oklch(0.75 0.22 155 / 0.4)' : 'oklch(0.62 0.24 25 / 0.3)'}` }}>
                    <Layers className="w-5 h-5" style={{ color: mcu.status === 'online' ? NEON_GREEN : NEON_RED }} />
                  </div>
                  <div>
                    <div className="font-orbitron text-xs font-bold" style={{ color: mcu.status === 'online' ? NEON_GREEN : NEON_RED }}>{mcu.name}</div>
                    <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.55 0.02 220)' }}>
                      {mcu.ip} · H.225:{mcu.h225Port} · RAS:{mcu.rasPort} · {mcu.vendor}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`cyber-tag ${mcu.status === 'online' ? 'cyber-tag-green' : 'cyber-tag-red'}`}>
                    <span className={`status-dot ${mcu.status === 'online' ? 'online' : 'error'}`} style={{ width: 6, height: 6 }} />
                    {mcu.status === 'online' ? '在线' : '离线'}
                  </span>
                  <span className={`cyber-tag ${mcu.type === 'hardware' ? 'cyber-tag-orange' : 'cyber-tag-purple'}`}>
                    {mcu.type === 'hardware' ? '硬件 MCU' : '软件 MCU'}
                  </span>
                  <button className="cyber-btn py-1 px-2.5 text-[10px]" onClick={() => toast.info('MCU 配置')}>
                    <Settings className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {[
                  { label: '最大会议数', value: `${mcu.maxConferences} 路`, color: NEON_BLUE },
                  { label: '活跃会议', value: `${mcu.activeConferences} 路`, color: NEON_ORANGE },
                  { label: '所属网守', value: gkConfigs.find(g => g.id === mcu.gkId)?.name ?? '-', color: NEON_CYAN },
                  { label: '利用率', value: `${((mcu.activeConferences / mcu.maxConferences) * 100).toFixed(0)}%`, color: NEON_GREEN },
                ].map(item => (
                  <div key={item.label} className="p-2.5 rounded-sm"
                    style={{ background: 'oklch(0.12 0.025 240 / 0.5)', border: '1px solid oklch(0.65 0.22 220 / 0.12)' }}>
                    <div className="section-label">{item.label}</div>
                    <div className="font-orbitron text-sm font-bold mt-0.5" style={{ color: item.color }}>{item.value}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="section-label mb-1.5">会议容量</div>
                <div className="cyber-progress">
                  <div className="cyber-progress-bar"
                    style={{ width: `${(mcu.activeConferences / mcu.maxConferences) * 100}%`, background: `linear-gradient(90deg, ${NEON_GREEN}, ${NEON_CYAN})` }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>0</span>
                  <span className="font-mono-code text-[9px]" style={{ color: NEON_GREEN }}>{mcu.activeConferences} / {mcu.maxConferences}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Tab: 混合注册状态 ── */}
      {activeTab === 'mixed' && (
        <div className="space-y-3">
          <div className="section-label">SIP / H.323 混合注册状态</div>
          <div className="p-3 rounded-sm mb-2"
            style={{ background: 'oklch(0.65 0.22 220 / 0.06)', border: '1px solid oklch(0.65 0.22 220 / 0.2)' }}>
            <div className="font-mono-code text-[10px]" style={{ color: 'oklch(0.60 0.015 220)' }}>
              以下展示同时具有 SIP 和 H.323 注册关联的终端，以及各自的注册状态。
              SIP 分机与 H.323 别名通过 IP 地址自动关联，或在账号管理中手动绑定。
            </div>
          </div>
          <div className="space-y-2">
            {endpoints.filter(ep => ep.sipLinked).map(ep => {
              const st323 = STATUS_CONFIG[ep.status];
              const sipOnline = ep.status !== 'unregistered';
              return (
                <div key={ep.id} className="cyber-card p-3">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2 min-w-[160px]">
                      <div className="w-7 h-7 flex items-center justify-center rounded-sm"
                        style={{ background: 'oklch(0.58 0.26 290 / 0.12)', border: '1px solid oklch(0.58 0.26 290 / 0.35)' }}>
                        <Monitor className="w-3.5 h-3.5" style={{ color: NEON_PURPLE }} />
                      </div>
                      <div>
                        <div className="font-orbitron text-[10px] font-bold" style={{ color: NEON_PURPLE }}>H.323 {ep.alias}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={`status-dot ${st323.dot}`} style={{ width: 5, height: 5 }} />
                          <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{st323.label}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-0.5">
                      <ArrowRight className="w-3 h-3" style={{ color: 'oklch(0.65 0.22 220 / 0.5)' }} />
                      <span className="font-mono-code text-[8px]" style={{ color: 'oklch(0.40 0.02 220)' }}>互联</span>
                    </div>
                    <div className="flex items-center gap-2 min-w-[160px]">
                      <div className="w-7 h-7 flex items-center justify-center rounded-sm"
                        style={{ background: 'oklch(0.65 0.22 220 / 0.12)', border: '1px solid oklch(0.65 0.22 220 / 0.35)' }}>
                        <Phone className="w-3.5 h-3.5" style={{ color: NEON_BLUE }} />
                      </div>
                      <div>
                        <div className="font-orbitron text-[10px] font-bold" style={{ color: NEON_BLUE }}>SIP {ep.sipLinked}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={`status-dot ${sipOnline ? 'online' : 'offline'}`} style={{ width: 5, height: 5 }} />
                          <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{sipOnline ? '已注册' : '未注册'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{ep.ip}</span>
                      <span className={`cyber-tag ${ep.status !== 'unregistered' ? 'cyber-tag-green' : 'cyber-tag-orange'}`}>
                        {ep.status !== 'unregistered' ? '双协议在线' : '部分离线'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="section-label mt-4">仅 H.323 注册（无 SIP 关联）</div>
          <div className="space-y-2">
            {endpoints.filter(ep => !ep.sipLinked).map(ep => (
              <div key={ep.id} className="flex items-center justify-between p-2.5 rounded-sm"
                style={{ background: 'oklch(0.10 0.02 240 / 0.5)', border: '1px solid oklch(0.58 0.26 290 / 0.2)' }}>
                <div className="flex items-center gap-2">
                  <Monitor className="w-3.5 h-3.5" style={{ color: NEON_PURPLE }} />
                  <span className="font-orbitron text-xs font-bold" style={{ color: NEON_PURPLE }}>{ep.alias}</span>
                  <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{ep.ip}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`cyber-tag ${STATUS_CONFIG[ep.status].tag}`}>{STATUS_CONFIG[ep.status].label}</span>
                  <button className="cyber-btn py-0.5 px-2 text-[9px]"
                    onClick={() => toast.info(`为 ${ep.alias} 关联 SIP 分机`)}>
                    关联 SIP
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
