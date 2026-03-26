import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Link } from "wouter";

const CY = {
  cyan: "#00f5ff", magenta: "#ff00ff", yellow: "#ffff00",
  green: "#00ff88", red: "#ff2244", orange: "#ff8800",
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
function CyInput({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="block text-xs font-mono mb-1" style={{ color: CY.cyan + "88" }}>{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 rounded text-xs font-mono outline-none"
        style={{ background: "#000a0f", border: `1px solid ${CY.cyan}33`, color: CY.cyan, caretColor: CY.cyan }} />
    </div>
  );
}
function CySelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div>
      <label className="block text-xs font-mono mb-1" style={{ color: CY.cyan + "88" }}>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded text-xs font-mono outline-none"
        style={{ background: "#000a0f", border: `1px solid ${CY.cyan}33`, color: CY.cyan }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

const ALIAS_TYPES = [
  { value: "e164", label: "E.164 (电话号码)" },
  { value: "h323id", label: "H.323 ID" },
  { value: "email", label: "Email 地址" },
  { value: "url", label: "URL" },
];

const STATUS_OPTS = [
  { value: "online", label: "在线" },
  { value: "offline", label: "离线" },
  { value: "error", label: "错误" },
];

type Endpoint = {
  id: number;
  alias: string;
  aliasType: string;
  ipAddress?: string | null;
  port?: number | null;
  gatekeeperId?: string | null;
  bandwidth?: number | null;
  sipLinked?: string | null;
  notes?: string | null;
  enabled?: boolean | null;
  status?: string | null;
  h323Linked?: string | null;
  lastSeen?: Date | null;
};

type FormData = {
  alias: string; aliasType: string; ipAddress: string; port: string;
  gatekeeperId: string; bandwidth: string; sipLinked: string; notes: string; enabled: boolean;
};

const emptyForm: FormData = {
  alias: "", aliasType: "e164", ipAddress: "", port: "1720",
  gatekeeperId: "", bandwidth: "1024", sipLinked: "", notes: "", enabled: true,
};

export default function H323Terminals() {
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data: endpoints = [], isLoading } = trpc.h323.list.useQuery();

  const createMut = trpc.h323.create.useMutation({
    onSuccess: () => { utils.h323.list.invalidate(); setShowForm(false); setForm(emptyForm); toast.success("终端已添加"); },
    onError: (e) => toast.error(`添加失败: ${e.message}`),
  });
  const updateMut = trpc.h323.update.useMutation({
    onSuccess: () => { utils.h323.list.invalidate(); setShowForm(false); setEditId(null); setForm(emptyForm); toast.success("终端已更新"); },
    onError: (e) => toast.error(`更新失败: ${e.message}`),
  });
  const deleteMut = trpc.h323.delete.useMutation({
    onSuccess: () => { utils.h323.list.invalidate(); setDeleteConfirm(null); toast.success("终端已删除"); },
    onError: (e) => toast.error(`删除失败: ${e.message}`),
  });

  const filtered = endpoints.filter(ep =>
    ep.alias.toLowerCase().includes(search.toLowerCase()) ||
    (ep.ipAddress || "").includes(search) ||
    (ep.notes || "").toLowerCase().includes(search.toLowerCase())
  );

  function openEdit(ep: Endpoint) {
    setEditId(ep.id);
    setForm({
      alias: ep.alias, aliasType: ep.aliasType || "e164",
      ipAddress: ep.ipAddress || "", port: String(ep.port || 1720),
      gatekeeperId: ep.gatekeeperId || "", bandwidth: String(ep.bandwidth || 1024),
      sipLinked: ep.sipLinked || "", notes: ep.notes || "", enabled: ep.enabled !== false,
    });
    setShowForm(true);
  }

  function handleSubmit() {
    const payload = {
      alias: form.alias, aliasType: form.aliasType as "e164" | "h323id" | "email" | "url",
      ipAddress: form.ipAddress || undefined, port: Number(form.port) || 1720,
      gatekeeperId: form.gatekeeperId || undefined, bandwidth: Number(form.bandwidth) || 1024,
      sipLinked: form.sipLinked || undefined, notes: form.notes || undefined, enabled: form.enabled,
    };
    if (editId !== null) {
      updateMut.mutate({ id: editId, data: payload });
    } else {
      createMut.mutate(payload);
    }
  }

  return (
    <div className="min-h-screen p-6 font-mono" style={{ background: CY.bg, color: CY.cyan }}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link href="/h323">
              <button className="text-xs font-mono px-2 py-1 rounded" style={{ color: CY.cyan + "66", border: `1px solid ${CY.border}` }}>← NEXUS</button>
            </Link>
            <GlowText size="text-2xl" color={CY.magenta}>◎ H.323 TERMINAL REGISTRY</GlowText>
          </div>
          <div className="text-xs" style={{ color: CY.cyan + "55" }}>
            {endpoints.length} REGISTERED · {endpoints.filter(e => e.status === "online").length} ONLINE · {endpoints.filter(e => e.status === "offline").length} OFFLINE
          </div>
        </div>
        <Button onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm); }}
          className="font-mono text-xs"
          style={{ background: CY.magenta + "22", border: `1px solid ${CY.magenta}66`, color: CY.magenta }}>
          + ADD TERMINAL
        </Button>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="SEARCH ALIAS / IP / NOTES..."
          className="w-full max-w-md px-4 py-2 rounded text-xs font-mono outline-none"
          style={{ background: CY.panel, border: `1px solid ${CY.cyan}33`, color: CY.cyan, caretColor: CY.cyan }} />
      </div>

      {/* Table */}
      <div className="relative rounded-lg overflow-hidden"
        style={{ background: CY.panel, border: `1px solid ${CY.border}` }}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr style={{ borderBottom: `1px solid ${CY.cyan}22`, background: CY.cyan + "08" }}>
                {["STATUS", "ALIAS", "TYPE", "IP ADDRESS", "PORT", "GK ID", "SIP LINKED", "BANDWIDTH", "NOTES", "ACTIONS"].map(h => (
                  <th key={h} className="px-3 py-3 text-left" style={{ color: CY.cyan + "88" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={10} className="text-center py-12" style={{ color: CY.cyan + "44" }}>LOADING TERMINAL DATA...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12">
                    <div style={{ color: CY.cyan + "44" }}>
                      <div className="text-3xl mb-2">◎</div>
                      <div>NO TERMINALS REGISTERED</div>
                      <div className="mt-2 text-xs" style={{ color: CY.cyan + "33" }}>Click + ADD TERMINAL to register an H.323 endpoint</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((ep, i) => (
                  <tr key={ep.id}
                    style={{ borderBottom: `1px solid ${CY.border}`, background: i % 2 === 0 ? "transparent" : CY.cyan + "04" }}>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <StatusDot online={ep.status === "online"} />
                        <span className="text-xs" style={{ color: ep.status === "online" ? CY.green : ep.status === "error" ? CY.red : CY.cyan + "55" }}>
                          {(ep.status || "UNKNOWN").toUpperCase()}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3"><GlowText color={CY.magenta}>{ep.alias}</GlowText></td>
                    <td className="px-3 py-3">
                      <span className="px-2 py-0.5 rounded text-xs"
                        style={{ background: CY.cyan + "22", color: CY.cyan, border: `1px solid ${CY.cyan}44` }}>
                        {(ep.aliasType || "e164").toUpperCase()}
                      </span>
                    </td>
                    <td className="px-3 py-3" style={{ color: CY.orange }}>{ep.ipAddress || <span style={{ color: CY.cyan + "33" }}>DYNAMIC</span>}</td>
                    <td className="px-3 py-3" style={{ color: CY.green }}>{ep.port || 1720}</td>
                    <td className="px-3 py-3" style={{ color: CY.yellow }}>{ep.gatekeeperId || <span style={{ color: CY.cyan + "33" }}>—</span>}</td>
                    <td className="px-3 py-3" style={{ color: CY.cyan + "88" }}>{ep.sipLinked || <span style={{ color: CY.cyan + "33" }}>—</span>}</td>
                    <td className="px-3 py-3" style={{ color: CY.cyan + "88" }}>{ep.bandwidth || 1024} kbps</td>
                    <td className="px-3 py-3 max-w-32 truncate" style={{ color: CY.cyan + "66" }}>{ep.notes || "—"}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(ep)}
                          className="px-2 py-1 rounded text-xs font-mono"
                          style={{ background: CY.cyan + "22", color: CY.cyan, border: `1px solid ${CY.cyan}44` }}>
                          EDIT
                        </button>
                        {deleteConfirm === ep.id ? (
                          <div className="flex gap-1">
                            <button onClick={() => deleteMut.mutate({ id: ep.id })}
                              className="px-2 py-1 rounded text-xs font-mono"
                              style={{ background: CY.red + "33", color: CY.red, border: `1px solid ${CY.red}66` }}>
                              CONFIRM
                            </button>
                            <button onClick={() => setDeleteConfirm(null)}
                              className="px-2 py-1 rounded text-xs font-mono"
                              style={{ background: CY.cyan + "11", color: CY.cyan + "66", border: `1px solid ${CY.border}` }}>
                              CANCEL
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => setDeleteConfirm(ep.id)}
                            className="px-2 py-1 rounded text-xs font-mono"
                            style={{ background: CY.red + "11", color: CY.red + "88", border: `1px solid ${CY.red}33` }}>
                            DEL
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(3,7,18,0.92)" }}>
          <div className="relative w-full max-w-lg mx-4 rounded-lg p-6"
            style={{ background: CY.panel, border: `1px solid ${CY.magenta}66`, boxShadow: `0 0 40px ${CY.magenta}22` }}>
            <div className="absolute top-0 left-0 w-full h-0.5" style={{ background: `linear-gradient(90deg, transparent, ${CY.magenta}, transparent)` }} />
            <div className="flex items-center justify-between mb-5">
              <GlowText color={CY.magenta} size="text-base">{editId ? "◎ EDIT TERMINAL" : "◎ ADD TERMINAL"}</GlowText>
              <button onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); }}
                className="text-xs font-mono px-2 py-1 rounded"
                style={{ color: CY.cyan + "66", border: `1px solid ${CY.border}` }}>✕ CLOSE</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <CyInput label="H.323 ALIAS *" value={form.alias} onChange={v => setForm(f => ({ ...f, alias: v }))} placeholder="e.g. 8001 or terminal-01" />
              <CySelect label="ALIAS TYPE" value={form.aliasType} onChange={v => setForm(f => ({ ...f, aliasType: v }))} options={ALIAS_TYPES} />
              <CyInput label="IP ADDRESS" value={form.ipAddress} onChange={v => setForm(f => ({ ...f, ipAddress: v }))} placeholder="192.168.1.100" />
              <CyInput label="H.323 PORT" value={form.port} onChange={v => setForm(f => ({ ...f, port: v }))} placeholder="1720" type="number" />
              <CyInput label="GATEKEEPER ID" value={form.gatekeeperId} onChange={v => setForm(f => ({ ...f, gatekeeperId: v }))} placeholder="optional" />
              <CyInput label="BANDWIDTH (kbps)" value={form.bandwidth} onChange={v => setForm(f => ({ ...f, bandwidth: v }))} placeholder="1024" type="number" />
              <CyInput label="SIP LINKED EXT" value={form.sipLinked} onChange={v => setForm(f => ({ ...f, sipLinked: v }))} placeholder="e.g. 8001" />
              <div className="flex items-center gap-2 pt-5">
                <input type="checkbox" checked={form.enabled} onChange={e => setForm(f => ({ ...f, enabled: e.target.checked }))}
                  className="w-4 h-4" style={{ accentColor: CY.cyan }} />
                <label className="text-xs font-mono" style={{ color: CY.cyan + "88" }}>ENABLED</label>
              </div>
              <div className="col-span-2">
                <CyInput label="NOTES" value={form.notes} onChange={v => setForm(f => ({ ...f, notes: v }))} placeholder="Optional description" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={handleSubmit}
                disabled={!form.alias || createMut.isPending || updateMut.isPending}
                className="flex-1 py-2 rounded text-sm font-mono font-bold disabled:opacity-50"
                style={{ background: CY.magenta + "33", border: `1px solid ${CY.magenta}88`, color: CY.magenta }}>
                {createMut.isPending || updateMut.isPending ? "PROCESSING..." : editId ? "UPDATE TERMINAL" : "REGISTER TERMINAL"}
              </button>
              <button onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); }}
                className="px-4 py-2 rounded text-sm font-mono"
                style={{ background: CY.cyan + "11", border: `1px solid ${CY.border}`, color: CY.cyan + "66" }}>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
