import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Building2,
  Check,
  Globe,
  HandCoins,
  Mail,
  MapPin,
  Plus,
  Shield,
  Sliders,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import Layout from '../components/Layout';
import { StatusBadge } from '../components/Ui';
import { ROLE_LABELS, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../lib/api';

const ACTION_BADGES = {
  Create: 'bg-emerald-100 text-emerald-700',
  Update: 'bg-amber-100 text-amber-700',
  Approve: 'bg-blue-100 text-blue-700',
  Delete: 'bg-rose-100 text-rose-700',
  Reject: 'bg-rose-100 text-rose-700',
  Login: 'bg-sky-100 text-sky-700',
};

export default function SettingsPage() {
  const { user } = useAuth();
  const { language, setLanguage, languages } = useLanguage();
  const [config, setConfig] = useState(null);
  const [flows, setFlows] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [societies, setSocieties] = useState([]);
  const [newSociety, setNewSociety] = useState({ name: '', areaName: 'Mira Road East', wing: 'A-Wing' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  async function load() {
    const [cfg, fl, aud, soc] = await Promise.all([
      api.get('/settings').catch(() => ({})),
      api.get('/bot/flows').catch(() => []),
      api.get('/audit-logs?limit=15').catch(() => []),
      api.get('/masters/societies').catch(() => []),
    ]);
    setConfig(cfg);
    setFlows(Array.isArray(fl) ? fl : []);
    setAuditLogs(Array.isArray(aud) ? aud : []);
    setSocieties(Array.isArray(soc) ? soc : []);
  }

  useEffect(() => {
    load();
  }, []);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  async function handleSaveConfig(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/settings', config || {});
      notify('Account & workspace settings saved');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishFlow(id) {
    await api.post(`/bot/flows/${id}/publish`, {});
    notify('Bot flow published');
    await load();
  }

  async function handleAddSociety(e) {
    e.preventDefault();
    if (!newSociety.name.trim()) return;
    await api.post('/masters/societies', newSociety);
    setNewSociety({ name: '', areaName: 'Mira Road East', wing: 'A-Wing' });
    notify('Society added to Master DB');
    await load();
  }

  const initials = (user?.name || 'ND')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeLangLabel = languages.find((l) => l.code === language)?.label || 'English';

  return (
    <Layout
      title="Account & Workspace Settings"
      subtitle="Manage your profile preferences, 11-language UI, commission slabs, societies, bot flows & audit trail"
    >
      {toast && (
        <div className="mb-5 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-2 shadow-lg">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Executive Account Hero Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#071a3d] via-[#0c275a] to-[#11429a] text-white p-5 sm:p-7 mb-6 shadow-lg shadow-blue-950/15 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-sky-400/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#0b63f3] to-[#38bdf8] text-white font-extrabold text-xl sm:text-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0 border border-white/20">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight truncate">
                  {user?.name || 'CRM User'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[11px] font-bold">
                  {ROLE_LABELS[user?.role] || user?.role || 'Admin'}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-blue-100/85">
                <span className="inline-flex items-center gap-1.5 break-all">
                  <Mail className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  {user?.email || '—'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  {user?.department || 'Executive'}
                </span>
                {user?.assignedArea && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    {user.assignedArea}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3 py-2.5 text-center">
              <div className="text-base sm:text-lg font-extrabold">{societies.length}</div>
              <div className="text-[10px] text-blue-200/80 uppercase font-semibold">Societies</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3 py-2.5 text-center">
              <div className="text-base sm:text-lg font-extrabold">{flows.length}</div>
              <div className="text-[10px] text-blue-200/80 uppercase font-semibold">Bot Flows</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3 py-2.5 text-center">
              <div className="text-base sm:text-lg font-extrabold">11</div>
              <div className="text-[10px] text-blue-200/80 uppercase font-semibold">Languages</div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Row: Language + Commission Slabs & Society Master */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <form
          onSubmit={handleSaveConfig}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-5 text-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Preferences & Commission Slabs</h3>
                <p className="text-[11px] text-slate-400">Language, payout rates & automation rules</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-[11px]">
              {activeLangLabel.split(' ')[0]}
            </span>
          </div>

          <div>
            <label className="flex items-center gap-1.5 font-bold text-slate-700 mb-1.5">
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              Active UI Language (11 Languages)
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-semibold text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {config?.commissionSlabs && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <HandCoins className="w-3.5 h-3.5 text-emerald-600" />
                Commission Slabs (%)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Property Sale (Watchman %)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={config.commissionSlabs.propertySaleWatchmanPct}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        commissionSlabs: {
                          ...config.commissionSlabs,
                          propertySaleWatchmanPct: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-900"
                  />
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Property Rental (Watchman %)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={config.commissionSlabs.propertyRentalWatchmanPct ?? 50}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        commissionSlabs: {
                          ...config.commissionSlabs,
                          propertyRentalWatchmanPct: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-900"
                  />
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Home Loan (Watchman %)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={config.commissionSlabs.homeLoanWatchmanPct}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        commissionSlabs: {
                          ...config.commissionSlabs,
                          homeLoanWatchmanPct: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-900"
                  />
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Property Sale (Mktg Exec %)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={config.commissionSlabs.propertySaleMarketingExecPct ?? 0.5}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        commissionSlabs: {
                          ...config.commissionSlabs,
                          propertySaleMarketingExecPct: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-900"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 cursor-pointer">
              <span className="font-semibold text-slate-700">Auto Duplicate Check</span>
              <input
                type="checkbox"
                checked={Boolean(config?.autoDuplicateCheck ?? true)}
                onChange={(e) => setConfig({ ...(config || {}), autoDuplicateCheck: e.target.checked })}
                className="rounded text-blue-600"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 cursor-pointer">
              <span className="font-semibold text-slate-700">Round-Robin Auto Assign</span>
              <input
                type="checkbox"
                checked={Boolean(config?.autoRoundRobinAssignment ?? true)}
                onChange={(e) =>
                  setConfig({ ...(config || {}), autoRoundRobinAssignment: e.target.checked })
                }
                className="rounded text-blue-600"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] hover:opacity-95 text-white font-bold flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition disabled:opacity-60"
          >
            <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>

        {/* Society Master Quick Add */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm text-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Society Database Master</h3>
                <p className="text-[11px] text-slate-400">Used across Watchman & Lead dropdowns</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold whitespace-nowrap shrink-0">
              Total {societies.length}
            </span>
          </div>

          <form onSubmit={handleAddSociety} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-4">
            <input
              required
              value={newSociety.name}
              onChange={(e) => setNewSociety({ ...newSociety, name: e.target.value })}
              placeholder="New Society Name"
              className="sm:col-span-6 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2 outline-none focus:border-emerald-500"
            />
            <input
              value={newSociety.areaName}
              onChange={(e) => setNewSociety({ ...newSociety, areaName: e.target.value })}
              placeholder="Area"
              className="sm:col-span-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2 outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <div className="flex-1 max-h-64 overflow-y-auto space-y-2 pr-1">
            {societies.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="font-bold text-slate-800">{s.name}</div>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 font-semibold">
                    {s.areaName}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-semibold">
                    {s.wing}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: WhatsApp Bot Flows + Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">WhatsApp Bot Question Flows</h3>
                <p className="text-[11px] text-slate-400">Draft & published Watchman workflows</p>
              </div>
            </div>
            <Link
              to="/bot-builder"
              className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 inline-flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" /> Open 3-Panel Builder
            </Link>
          </div>

          <div className="space-y-2.5">
            {flows.map((f) => (
              <div
                key={f.id}
                className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 break-words">{f.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {f.flowType} • Version {f.version}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={f.status} />
                  <button
                    onClick={() => handlePublishFlow(f.id)}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 transition"
                  >
                    Publish v{f.version + 1}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm text-xs">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">System Audit Trail</h3>
                <p className="text-[11px] text-slate-400">Recent account & CRM changes</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold whitespace-nowrap shrink-0">
              {auditLogs.length} Logs
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/60 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ACTION_BADGES[log.action] || 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {log.action}
                    </span>
                    <span className="font-bold text-slate-800">
                      {log.entity} #{log.entityId}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 break-all">
                    {log.userEmail || 'System'} • {log.role || '—'}
                  </div>
                </div>
                <div className="text-[10px] font-semibold text-slate-400 shrink-0">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
