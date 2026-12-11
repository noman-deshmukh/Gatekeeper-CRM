import React, { useEffect, useState } from 'react';
import { Filter, Handshake, Pencil, Plus, QrCode, Trash2, Wallet } from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, KpiCard, Modal, StatusBadge, ToastBanner, formatINR } from '../components/Ui';
import WhatsAppQrModal from '../components/WhatsAppQrModal';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../lib/api';

const SCORE_ITEMS = [
  { key: 'mobileOtpVerified', label: 'Mobile OTP Verified (+20 pts)', pts: 20 },
  { key: 'whatsappVerified', label: 'WhatsApp Verified (+10 pts)', pts: 10 },
  { key: 'securityIdUploaded', label: 'Security ID Uploaded (+20 pts)', pts: 20 },
  { key: 'selfieUploaded', label: 'Selfie Uploaded (+10 pts)', pts: 10 },
  { key: 'societyVerified', label: 'Society Verified (+30 pts)', pts: 30 },
  { key: 'experienceVerified', label: 'Experience Verified (+10 pts)', pts: 10 },
];

export default function PartnersPage() {
  const { languages } = useLanguage();
  const [partners, setPartners] = useState([]);
  const [societies, setSocieties] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [walletData, setWalletData] = useState(null);
  const [qrTarget, setQrTarget] = useState(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    societyName: 'Lodha Aqua (Dahisar East)',
    buildingWing: '',
    language: 'hi',
    status: 'Pending',
    mobileOtpVerified: true,
    whatsappVerified: true,
    securityIdUploaded: false,
    securityIdKey: '',
    selfieUploaded: false,
    selfieKey: '',
    societyVerified: false,
    experienceVerified: false,
  });
  const [uploadingField, setUploadingField] = useState('');

  async function load() {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (tierFilter) params.set('tier', tierFilter);
    if (search.trim()) params.set('search', search.trim());
    const data = await api.get(`/partners?${params.toString()}`);
    setPartners(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [statusFilter, tierFilter, search]);

  useEffect(() => {
    api.get('/masters/societies').then((d) => Array.isArray(d) && setSocieties(d)).catch(() => {});
  }, []);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  const previewScore = SCORE_ITEMS.reduce((s, item) => s + (form[item.key] ? item.pts : 0), 0);
  const previewTier =
    previewScore >= 81
      ? 'Platinum'
      : previewScore >= 61
      ? 'Gold'
      : previewScore >= 41
      ? 'Silver'
      : 'Bronze';

  function openCreate() {
    setEditing(null);
    setForm({
      name: '',
      phone: '',
      email: '',
      societyName: societies[0] ? `${societies[0].name} (${societies[0].areaName})` : 'Lodha Aqua',
      buildingWing: '',
      language: 'hi',
      status: 'Pending',
      mobileOtpVerified: true,
      whatsappVerified: true,
      securityIdUploaded: true,
      securityIdKey: '',
      selfieUploaded: false,
      selfieKey: '',
      societyVerified: false,
      experienceVerified: false,
    });
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    setForm({
      name: p.name || '',
      phone: p.phone || '',
      email: p.email || '',
      societyName: p.societyName || '',
      buildingWing: p.buildingWing || '',
      language: p.language || 'hi',
      status: p.status || 'Pending',
      mobileOtpVerified: Boolean(p.mobileOtpVerified),
      whatsappVerified: Boolean(p.whatsappVerified),
      securityIdUploaded: Boolean(p.securityIdUploaded),
      securityIdKey: p.securityIdKey || '',
      selfieUploaded: Boolean(p.selfieUploaded),
      selfieKey: p.selfieKey || '',
      societyVerified: Boolean(p.societyVerified),
      experienceVerified: Boolean(p.experienceVerified),
    });
    setModalOpen(true);
  }

  async function handleDocUpload(fieldKey, flagKey, folder, file) {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const uploaded = await api.uploadFile(folder, file);
      setForm((prev) => ({ ...prev, [fieldKey]: uploaded.key, [flagKey]: true }));
      notify(`Uploaded to ${uploaded.storage.toUpperCase()}: ${file.name}`);
    } catch (err) {
      notify(err.message || 'Upload failed');
    } finally {
      setUploadingField('');
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (editing) {
      await api.patch(`/partners/${editing.id}`, form);
      notify(`Updated ${form.name} (${previewScore}/100 pts)`);
    } else {
      const created = await api.post('/partners', form);
      notify(`Registered ${created.partnerCode} (${created.tier})`);
    }
    setModalOpen(false);
    await load();
  }

  async function openWallet(id) {
    const w = await api.get(`/partners/${id}/wallet`);
    setWalletData(w);
  }

  async function handleDelete(p) {
    await api.delete(`/partners/${p.id}`);
    notify(`Removed ${p.name}`);
    await load();
  }

  const activeCount = partners.filter((p) => p.status === 'Active').length;
  const topTierCount = partners.filter((p) => p.tier === 'Gold' || p.tier === 'Platinum').length;

  return (
    <Layout
      title="Partners & Watchmen"
      subtitle="100-Point Verification Engine, Tier Rewards & Partner Wallets"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <ToastBanner message={toast} />

      <ExecutiveHero
        icon={Handshake}
        badge="Partner Network"
        title="Watchman Partners"
        subtitle="Onboard security guards with 100-point S3 KYC & reward tier tracking"
        stats={[
          { label: 'Total', value: partners.length },
          { label: 'Active', value: activeCount },
          { label: 'Gold+', value: topTierCount },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setQrTarget(null);
                setQrOpen(true);
              }}
              className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" /> WhatsApp QR
            </button>
            <button
              onClick={openCreate}
              className="px-4 py-2.5 rounded-xl bg-white text-[#0c234d] hover:bg-blue-50 text-xs font-extrabold flex items-center gap-1.5 shadow-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Register Watchman
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <KpiCard title="Total Partners" value={partners.length} tone="blue" />
        <KpiCard title="Active Verified" value={activeCount} tone="green" />
        <KpiCard title="Gold / Platinum" value={topTierCount} tone="purple" />
        <KpiCard
          title="Total Partner Commissions"
          value={formatINR(partners.reduce((s, p) => s + Number(p.totalCommission || 0), 0))}
          tone="amber"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 shadow-sm flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 mr-1">
            <Filter className="w-3.5 h-3.5 text-blue-600" /> Filters:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Tiers</option>
            <option value="Platinum">Platinum</option>
            <option value="Gold">Gold</option>
            <option value="Silver">Silver</option>
            <option value="Bronze">Bronze</option>
          </select>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search watchman, GP code, society..."
          className="rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-xs w-full sm:w-64 outline-none focus:border-blue-500"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 pb-0">
          <CardHeader
            icon={Handshake}
            iconTone="green"
            title="Registered Watchmen"
            subtitle="Inspect wallets, upload KYC photos & manage verification scores"
            pill={`Total ${partners.length}`}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3 font-bold">Partner ID</th>
                <th className="px-4 py-3 font-bold">Watchman</th>
                <th className="px-4 py-3 font-bold">Society & Wing</th>
                <th className="px-4 py-3 font-bold">Verification Score</th>
                <th className="px-4 py-3 font-bold">Tier</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partners.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-blue-600 whitespace-nowrap">
                    {p.partnerCode}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{p.name}</div>
                    <div className="text-[11px] text-slate-400">{p.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-700">{p.societyName || '—'}</div>
                    <div className="text-[11px] text-slate-400">{p.buildingWing || '—'}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${p.verificationScore}%` }}
                        />
                      </div>
                      <span className="font-bold text-slate-700">{p.verificationScore}/100</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.tier} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => {
                          setQrTarget(p);
                          setQrOpen(true);
                        }}
                        className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                        title="WhatsApp QR & Link"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openWallet(p.id)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600"
                        title="Partner Wallet"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-600"
                        title="Edit & Verify"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register / Verify Watchman Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Verify Partner ${editing.partnerCode}` : 'Register Watchman Partner'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Mobile Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Society</label>
              <input
                value={form.societyName}
                onChange={(e) => setForm({ ...form, societyName: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Building / Wing</label>
              <input
                value={form.buildingWing}
                onChange={(e) => setForm({ ...form, buildingWing: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Preferred Language (11)</label>
              <select
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Partner Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                <option value="Pending">Pending</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-slate-200 rounded-2xl p-3 bg-slate-50">
            <div>
              <label className="block font-semibold mb-1">Security ID Photo (S3)</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) =>
                  handleDocUpload('securityIdKey', 'securityIdUploaded', 'partners/security-id', e.target.files?.[0])
                }
                className="w-full text-[11px]"
              />
              {uploadingField === 'securityIdKey' && (
                <div className="text-[10px] text-blue-600 mt-1">Uploading to S3...</div>
              )}
              {form.securityIdKey && (
                <a
                  href={api.fileUrl(form.securityIdKey)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-emerald-700 font-bold underline mt-1 inline-block"
                >
                  View Security ID
                </a>
              )}
            </div>
            <div>
              <label className="block font-semibold mb-1">Watchman Selfie (S3)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleDocUpload('selfieKey', 'selfieUploaded', 'partners/selfie', e.target.files?.[0])
                }
                className="w-full text-[11px]"
              />
              {uploadingField === 'selfieKey' && (
                <div className="text-[10px] text-blue-600 mt-1">Uploading to S3...</div>
              )}
              {form.selfieKey && (
                <a
                  href={api.fileUrl(form.selfieKey)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] text-emerald-700 font-bold underline mt-1 inline-block"
                >
                  View Selfie
                </a>
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl p-3 space-y-2 bg-slate-50">
            <div className="font-bold text-slate-800">100-Point Verification Checklist</div>
            {SCORE_ITEMS.map((item) => (
              <label key={item.key} className="flex items-center justify-between cursor-pointer">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(form[item.key])}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                />
              </label>
            ))}
            <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-blue-700">
              <span>Verification Score Preview:</span>
              <span>
                {previewScore} / 100 pts ({previewTier})
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] text-white font-bold shadow-md"
            >
              Save Partner
            </button>
          </div>
        </form>
      </Modal>

      {/* Wallet Modal */}
      <Modal
        open={Boolean(walletData)}
        onClose={() => setWalletData(null)}
        title={`Partner Wallet — ${walletData?.partnerCode || ''}`}
      >
        {walletData && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-blue-50">
                <div className="text-slate-500 font-semibold">Total Earned</div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {formatINR(walletData.totalEarned)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50">
                <div className="text-slate-500 font-semibold">Paid</div>
                <div className="text-lg font-extrabold text-emerald-700 mt-0.5">
                  {formatINR(walletData.paid)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-50">
                <div className="text-slate-500 font-semibold">Approved (Ready)</div>
                <div className="text-lg font-extrabold text-amber-700 mt-0.5">
                  {formatINR(walletData.pending)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-100">
                <div className="text-slate-500 font-semibold">Under Verification</div>
                <div className="text-lg font-extrabold text-slate-700 mt-0.5">
                  {formatINR(walletData.underVerification)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <WhatsAppQrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        partner={qrTarget}
        onNotify={notify}
      />
    </Layout>
  );
}
