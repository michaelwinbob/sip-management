/* ============================================================
   SipAccounts — SIP 账号管理 (Real API)
   ============================================================ */
import { useState } from "react";
import { Plus, Edit2, Trash2, Video, Phone, Radio, Monitor, Save, X, RefreshCw, KeyRound, Eye, EyeOff } from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const NEON_BLUE   = 'oklch(0.65 0.22 220)';
const NEON_CYAN   = 'oklch(0.72 0.18 195)';
const NEON_GREEN  = 'oklch(0.75 0.22 155)';
const NEON_RED    = 'oklch(0.62 0.24 25)';
const NEON_ORANGE = 'oklch(0.72 0.19 55)';
const NEON_PURPLE = 'oklch(0.58 0.26 290)';

const TYPE_MAP: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  endpoint:  { label: '终端',   color: NEON_CYAN,   icon: Phone },
  recording: { label: '录播',   color: NEON_PURPLE, icon: Video },
  gateway:   { label: '网关',   color: NEON_ORANGE, icon: Radio },
  webrtc:    { label: 'WebRTC', color: NEON_GREEN,  icon: Monitor },
};

const TRANSPORT_COLORS: Record<string, string> = {
  UDP: NEON_BLUE, TCP: NEON_CYAN, TLS: NEON_GREEN, WS: NEON_ORANGE, WSS: NEON_PURPLE,
};

interface NewAccountForm {
  extension: string; displayName: string; password: string;
  domain: string; type: "endpoint" | "recording" | "gateway" | "webrtc";
  transport: "UDP" | "TCP" | "TLS" | "WS" | "WSS";
  codec: string; maxCalls: number; natSupport: boolean;
  h323Linked: string; notes: string;
}

const defaultForm: NewAccountForm = {
  extension: "", displayName: "", password: "", domain: "localhost",
  type: "endpoint", transport: "UDP", codec: "G.711,G.722,H.264",
  maxCalls: 5, natSupport: true, h323Linked: "", notes: "",
};

export default function SipAccounts() {
  const [, navigate] = useLocation();
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Record<string, any>>({});
  const [form, setForm] = useState<NewAccountForm>(defaultForm);
  const [filterType, setFilterType] = useState<string>("all");
  const [resetExt, setResetExt] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  const utils = trpc.useUtils();
  const { data: accounts = [], isLoading } = trpc.sipAccounts.list.useQuery();

  const createMut = trpc.sipAccounts.create.useMutation({
    onSuccess: () => {
      utils.sipAccounts.list.invalidate();
      setShowAdd(false);
      setForm(defaultForm);
      toast.success("账号创建成功");
    },
    onError: (e) => toast.error(`创建失败: ${e.message}`),
  });

  const updateMut = trpc.sipAccounts.update.useMutation({
    onSuccess: () => {
      utils.sipAccounts.list.invalidate();
      setEditId(null);
      toast.success("账号更新成功");
    },
    onError: (e) => toast.error(`更新失败: ${e.message}`),
  });

  const resetPwdMut = trpc.sipAccounts.resetPassword.useMutation({
    onSuccess: () => {
      setResetExt(null);
      setNewPassword("");
      toast.success("密码重置成功，请重新注册 SIP 终端");
    },
    onError: (e) => toast.error(`密码重置失败: ${e.message}`),
  });

  const deleteMut = trpc.sipAccounts.delete.useMutation({
    onSuccess: () => {
      utils.sipAccounts.list.invalidate();
      toast.success("账号已删除");
    },
    onError: (e) => toast.error(`删除失败: ${e.message}`),
  });

  const filtered = filterType === "all" ? accounts : accounts.filter(a => a.type === filterType);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-orbitron text-sm font-bold" style={{ color: NEON_BLUE }}>SIP 账号管理</div>
          <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
            共 {accounts.length} 个账号 · 启用 {accounts.filter(a => a.enabled).length} 个
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => utils.sipAccounts.list.invalidate()}
            className="cyber-btn flex items-center gap-1.5 py-1 px-2 text-[10px]">
            <RefreshCw className="w-3 h-3" /> 刷新
          </button>
          <button onClick={() => setShowAdd(true)}
            className="cyber-btn flex items-center gap-2">
            <Plus className="w-3 h-3" /> 新增账号
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '总账号', value: accounts.length, color: NEON_BLUE },
          { label: '启用', value: accounts.filter(u => u.enabled).length, color: NEON_GREEN },
          { label: '录播账号', value: accounts.filter(u => u.type === 'recording').length, color: NEON_PURPLE },
          { label: '网关', value: accounts.filter(u => u.type === 'gateway').length, color: NEON_CYAN },
        ].map(s => (
          <div key={s.label} className="cyber-card p-3">
            <div className="section-label">{s.label}</div>
            <div className="font-orbitron text-xl font-bold mt-1" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {["all", "endpoint", "recording", "gateway", "webrtc"].map(t => (
          <button key={t} onClick={() => setFilterType(t)}
            className="font-mono-code text-[10px] px-3 py-1 rounded-sm transition-all"
            style={{
              background: filterType === t ? `${NEON_CYAN}18` : 'transparent',
              border: `1px solid ${filterType === t ? NEON_CYAN : 'oklch(0.65 0.22 220 / 0.2)'}`,
              color: filterType === t ? NEON_CYAN : 'oklch(0.55 0.02 220)',
            }}>
            {t === "all" ? "全部" : TYPE_MAP[t]?.label ?? t}
            {" "}({t === "all" ? accounts.length : accounts.filter(a => a.type === t).length})
          </button>
        ))}
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="cyber-card p-4" style={{ borderColor: `${NEON_GREEN}44` }}>
          <div className="flex items-center justify-between mb-3">
            <div className="section-label" style={{ color: NEON_GREEN }}>新建 SIP 账号</div>
            <button onClick={() => setShowAdd(false)}><X className="w-4 h-4" style={{ color: 'oklch(0.55 0.02 220)' }} /></button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              { key: "extension", label: "分机号", placeholder: "e.g. 1001" },
              { key: "displayName", label: "显示名称", placeholder: "e.g. 会议室A" },
              { key: "password", label: "密码", placeholder: "至少4位" },
              { key: "domain", label: "域名", placeholder: "localhost" },
              { key: "codec", label: "编解码", placeholder: "G.711,G.722" },
              { key: "h323Linked", label: "H.323 关联", placeholder: "别名 (可选)" },
            ].map(f => (
              <div key={f.key}>
                <label className="font-mono-code text-[9px] block mb-1" style={{ color: 'oklch(0.50 0.02 220)' }}>{f.label}</label>
                <input
                  className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                  style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)', outline: 'none' }}
                  placeholder={f.placeholder}
                  value={(form as any)[f.key]}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                />
              </div>
            ))}
            <div>
              <label className="font-mono-code text-[9px] block mb-1" style={{ color: 'oklch(0.50 0.02 220)' }}>类型</label>
              <select className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)' }}
                value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value as any }))}>
                <option value="endpoint">终端</option>
                <option value="recording">录播</option>
                <option value="gateway">网关</option>
                <option value="webrtc">WebRTC</option>
              </select>
            </div>
            <div>
              <label className="font-mono-code text-[9px] block mb-1" style={{ color: 'oklch(0.50 0.02 220)' }}>传输协议</label>
              <select className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)' }}
                value={form.transport} onChange={e => setForm(p => ({ ...p, transport: e.target.value as any }))}>
                {["UDP", "TCP", "TLS", "WS", "WSS"].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="font-mono-code text-[9px] block mb-1" style={{ color: 'oklch(0.50 0.02 220)' }}>最大并发</label>
              <input type="number" className="w-full px-2 py-1.5 font-mono-code text-xs rounded-sm"
                style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)', outline: 'none' }}
                min={1} max={100} value={form.maxCalls}
                onChange={e => setForm(p => ({ ...p, maxCalls: +e.target.value }))} />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.natSupport}
                onChange={e => setForm(p => ({ ...p, natSupport: e.target.checked }))} />
              <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>启用 NAT 穿透</span>
            </label>
            <button
              onClick={() => createMut.mutate(form)}
              disabled={createMut.isPending || !form.extension || !form.password}
              className="cyber-btn flex items-center gap-1.5 ml-auto">
              <Save className="w-3.5 h-3.5" />
              {createMut.isPending ? "创建中..." : "保存账号"}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="cyber-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid oklch(0.65 0.22 220 / 0.2)', background: 'oklch(0.12 0.025 240 / 0.5)' }}>
                {['分机号', '名称', '类型', '传输', '域名', '编解码', '并发', 'NAT', 'H.323关联', '状态', '操作'].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left section-label whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={11} className="text-center py-8 font-mono-code text-[10px]" style={{ color: 'oklch(0.45 0.02 220)' }}>加载中...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={11} className="text-center py-8 font-mono-code text-[10px]" style={{ color: 'oklch(0.40 0.02 220)' }}>暂无账号数据，点击「新增账号」添加</td></tr>
              ) : filtered.map((acc, i) => {
                const tp = TYPE_MAP[acc.type ?? "endpoint"] ?? TYPE_MAP.endpoint;
                const Icon = tp.icon;
                return (
                  <tr key={acc.id}
                    style={{
                      borderBottom: '1px solid oklch(0.65 0.22 220 / 0.08)',
                      background: i % 2 === 0 ? 'transparent' : 'oklch(0.65 0.22 220 / 0.02)',
                    }}
                    className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-3 py-2.5">
                      <span className="font-orbitron text-xs font-bold" style={{ color: NEON_BLUE }}>{acc.extension}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      {editId === acc.id ? (
                        <input className="w-full px-2 py-1 font-mono-code text-[10px] rounded-sm"
                          style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)', outline: 'none' }}
                          value={editData.displayName ?? acc.displayName ?? ""}
                          onChange={e => setEditData(p => ({ ...p, displayName: e.target.value }))} />
                      ) : (
                        <span className="font-mono-code text-xs" style={{ color: 'oklch(0.80 0.015 220)' }}>{acc.displayName ?? "-"}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="cyber-tag flex items-center gap-1 w-fit text-[9px]"
                        style={{ color: tp.color, background: `${tp.color}18`, border: `1px solid ${tp.color}40` }}>
                        <Icon className="w-2.5 h-2.5" /> {tp.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono-code text-[10px]" style={{ color: TRANSPORT_COLORS[acc.transport ?? "UDP"] }}>{acc.transport ?? "UDP"}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono-code text-[10px]" style={{ color: 'oklch(0.55 0.02 220)' }}>{acc.domain ?? "localhost"}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.50 0.02 220)' }}>{acc.codec ?? "G.711"}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="font-mono-code text-[10px]" style={{ color: NEON_ORANGE }}>{acc.maxCalls ?? 5}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span style={{ color: acc.natSupport ? NEON_GREEN : 'oklch(0.40 0.02 220)' }}>
                        {acc.natSupport ? "✓" : "✗"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      {acc.h323Linked ? (
                        <button onClick={() => navigate("/dashboard/h323")}
                          className="flex items-center gap-1 font-mono-code text-[9px]"
                          style={{ color: NEON_PURPLE }}>
                          <Monitor className="w-3 h-3" /> {acc.h323Linked}
                        </button>
                      ) : (
                        <span className="font-mono-code text-[9px]" style={{ color: 'oklch(0.35 0.02 220)' }}>—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {editId === acc.id ? (
                        <select className="w-16 px-1 py-0.5 font-mono-code text-[9px] rounded-sm"
                          style={{ background: 'oklch(0.13 0.025 240)', border: '1px solid oklch(0.65 0.22 220 / 0.3)', color: 'oklch(0.88 0.015 220)' }}
                          value={editData.enabled !== undefined ? String(editData.enabled) : String(acc.enabled)}
                          onChange={e => setEditData(p => ({ ...p, enabled: e.target.value === "true" }))}>
                          <option value="true">启用</option>
                          <option value="false">禁用</option>
                        </select>
                      ) : (
                        <span className="cyber-tag text-[9px]"
                          style={{
                            color: acc.enabled ? NEON_GREEN : NEON_RED,
                            background: acc.enabled ? `${NEON_GREEN}15` : `${NEON_RED}15`,
                            border: `1px solid ${acc.enabled ? NEON_GREEN : NEON_RED}40`,
                          }}>{acc.enabled ? "启用" : "禁用"}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        {editId === acc.id ? (
                          <>
                            <button onClick={() => updateMut.mutate({ id: acc.id, data: editData })}
                              className="cyber-btn py-0.5 px-2 text-[9px] flex items-center gap-1"
                              style={{ borderColor: `${NEON_GREEN}60`, color: NEON_GREEN }}>
                              <Save className="w-2.5 h-2.5" /> 保存
                            </button>
                            <button onClick={() => setEditId(null)}
                              className="cyber-btn cyber-btn-danger py-0.5 px-2 text-[9px] flex items-center gap-1">
                              <X className="w-2.5 h-2.5" /> 取消
                            </button>
                          </>
                        ) : (
                          <>
                            <button className="cyber-btn py-0.5 px-2 text-[9px] flex items-center gap-1"
                              onClick={() => { setEditId(acc.id); setEditData({}); }}>
                              <Edit2 className="w-2.5 h-2.5" /> 编辑
                            </button>
                            <button className="cyber-btn py-0.5 px-2 text-[9px] flex items-center gap-1"
                              style={{ borderColor: `${NEON_ORANGE}60`, color: NEON_ORANGE }}
                              onClick={() => { setResetExt(acc.extension); setNewPassword(""); setShowPwd(false); }}>
                              <KeyRound className="w-2.5 h-2.5" /> 密码
                            </button>
                            <button className="cyber-btn cyber-btn-danger py-0.5 px-2 text-[9px] flex items-center gap-1"
                              onClick={() => { if (confirm(`确认删除账号 ${acc.extension}？`)) deleteMut.mutate({ id: acc.id }); }}>
                              <Trash2 className="w-2.5 h-2.5" /> 删除
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {/* Password Reset Dialog */}
      {resetExt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'oklch(0 0 0 / 0.7)', backdropFilter: 'blur(4px)' }}
          onClick={e => { if (e.target === e.currentTarget) setResetExt(null); }}
        >
          <div className="cyber-card p-5 w-80" style={{ borderColor: `${NEON_ORANGE}50` }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="font-orbitron text-sm font-bold" style={{ color: NEON_ORANGE }}>
                  重置密码
                </div>
                <div className="font-mono-code text-[10px] mt-0.5" style={{ color: 'oklch(0.50 0.02 220)' }}>
                  分机号: <span style={{ color: NEON_CYAN }}>{resetExt}</span>
                </div>
              </div>
              <button onClick={() => setResetExt(null)}>
                <X className="w-4 h-4" style={{ color: 'oklch(0.55 0.02 220)' }} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="font-mono-code text-[9px] block mb-1" style={{ color: 'oklch(0.50 0.02 220)' }}>
                  新密码 (至少4位)
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    className="w-full px-2 py-1.5 pr-8 font-mono-code text-xs rounded-sm"
                    style={{ background: 'oklch(0.13 0.025 240)', border: `1px solid ${NEON_ORANGE}50`, color: 'oklch(0.88 0.015 220)', outline: 'none' }}
                    placeholder="输入新密码..."
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && newPassword.length >= 4) resetPwdMut.mutate({ extension: resetExt!, newPassword }); }}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    onClick={() => setShowPwd(v => !v)}
                  >
                    {showPwd
                      ? <EyeOff className="w-3.5 h-3.5" style={{ color: 'oklch(0.50 0.02 220)' }} />
                      : <Eye className="w-3.5 h-3.5" style={{ color: 'oklch(0.50 0.02 220)' }} />
                    }
                  </button>
                </div>
              </div>
              <div className="font-mono-code text-[9px]" style={{ color: 'oklch(0.45 0.02 220)' }}>
                密码将同时更新 Kamailio subscriber 表，请在 SIP 终端重新注册。
              </div>
              <div className="flex gap-2">
                <button
                  className="flex-1 cyber-btn py-1.5 text-[10px] flex items-center justify-center gap-1.5"
                  style={{ borderColor: `${NEON_ORANGE}60`, color: NEON_ORANGE }}
                  disabled={newPassword.length < 4 || resetPwdMut.isPending}
                  onClick={() => resetPwdMut.mutate({ extension: resetExt!, newPassword })}
                >
                  <KeyRound className="w-3 h-3" />
                  {resetPwdMut.isPending ? '重置中...' : '确认重置'}
                </button>
                <button
                  className="cyber-btn py-1.5 px-3 text-[10px]"
                  onClick={() => setResetExt(null)}
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
