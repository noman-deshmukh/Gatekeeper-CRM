import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  Check,
  HandCoins,
  Handshake,
  IndianRupee,
  Landmark,
  PhoneCall,
  Plus,
  Upload,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, KpiCard, Modal, StatusBadge, ToastBanner, formatINR } from '../components/Ui';
import { api } from '../lib/api';
import { ROLE_BAR_COLORS, buildRoleDashboardView } from '../lib/roleDashboardConfig';

const ROLE_META = {
  operations: {
    title: 'Operations Manager Dashboard',
    badge: 'Operations',
    icon: Briefcase,
    subtitle: 'Partner verifications, lead distribution & team operations',
    tabs: ['Overview', 'Pending Verifications', 'Leads Distribution', 'Bot Flows'],
  },
  'marketing-manager': {
    title: 'Marketing Manager Dashboard',
    badge: 'Field Team',
    icon: Building2,
    subtitle: 'Field executives, watchman registrations & area coverage',
    tabs: ['Overview', 'Watchmen Network', 'Field Executives', 'Bot Flows'],
  },
  'marketing-executive': {
    title: 'Marketing Executive Dashboard',
    badge: 'Field Exec',
    icon: UserPlus,
    subtitle: 'Onboard society watchmen, 100-pt verification & field earnings',
    tabs: ['Overview', 'My Watchmen', 'Register Watchman', 'Commissions'],
  },
  telecaller: {
    title: 'Telecaller Dashboard',
    badge: 'Telecalling',
    icon: PhoneCall,
    subtitle: 'Call new leads, verify customer interest & qualify for Property/Loan teams',
    tabs: ['Overview', 'New & Follow-up Leads', 'Qualified Leads'],
  },
  property: {
    title: 'Property Executive Dashboard',
    badge: 'Property',
    icon: Building2,
    subtitle: 'My assigned property leads, site visits, negotiations & deal closures',
    tabs: ['Overview', 'My Leads', 'Site Visits', 'Closed Deals'],
  },
  loan: {
    title: 'Loan Executive Dashboard',
    badge: 'Home Loans',
    icon: Landmark,
    subtitle: 'Home loan applications, KYC verification, bank submission & disbursement',
    tabs: ['Overview', 'Applications', 'Disbursed / Sanctioned'],
  },
  accounts: {
    title: 'Accounts & Finance Dashboard',
    badge: 'Accounts',
    icon: Wallet,
    subtitle: 'Commission approvals, partner wallet balances & UPI/NEFT payouts',
    tabs: ['Overview', 'Pending Approvals', 'Payout History'],
  },
};

export default function RoleDashboardPage({ roleKey }) {
  const meta = ROLE_META[roleKey] || ROLE_META.operations;
  const [activeTab, setActiveTab] = useState(meta.tabs[0]);
  const [kpis, setKpis] = useState({});
  const [leads, setLeads] = useState([]);
  const [partners, setPartners] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [flows, setFlows] = useState([]);
  const [users, setUsers] = useState([]);
  const [toast, setToast] = useState('');

  // Quick Watchman Registration form (Marketing Executive)
  const [watchmanForm, setWatchmanForm] = useState({
    name: '',
    phone: '',
    societyName: 'Lodha Aqua (Dahisar East)',
    buildingWing: 'Tower 1',
    language: 'hi',
    mobileOtpVerified: true,
    whatsappVerified: true,
    securityIdUploaded: true,
    selfieUploaded: true,
    securityIdKey: '',
    selfieKey: '',
    societyVerified: false,
    experienceVerified: false,
  });

  // Site Visit Modal (Property Executive)
  const [visitLead, setVisitLead] = useState(null);
  const [visitFeedback, setVisitFeedback] = useState('Scheduled site visit with family');
  const [visitPhotoKeys, setVisitPhotoKeys] = useState([]);

  // Loan KYC Upload Modal (Loan Executive)
  const [loanLead, setLoanLead] = useState(null);
  const [loanDocs, setLoanDocs] = useState([]);

  useEffect(() => {
    setActiveTab(meta.tabs[0]);
    refreshData();
  }, [roleKey]);

  async function refreshData() {
    const [dash, l, p, c, pay, fl, u] = await Promise.all([
      api.get('/reports/dashboard').catch(() => ({ kpis: {} })),
      api.get('/leads').catch(() => []),
      api.get('/partners').catch(() => []),
      api.get('/commissions').catch(() => []),
      api.get('/commissions/payouts').catch(() => []),
      api.get('/bot/flows').catch(() => []),
      api.get('/users').catch(() => []),
    ]);
    setKpis(dash?.kpis || {});
    setLeads(Array.isArray(l) ? l : []);
    setPartners(Array.isArray(p) ? p : []);
    setCommissions(Array.isArray(c) ? c : []);
    setPayouts(Array.isArray(pay) ? pay : []);
    setFlows(Array.isArray(fl) ? fl : []);
    setUsers(Array.isArray(u) ? u : []);
  }

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  async function approvePartner(id) {
    await api.patch(`/partners/${id}`, { status: 'Active', societyVerified: true });
    notify('Partner approved & activated');
    refreshData();
  }

  async function updateLeadStatus(id, status) {
    await api.patch(`/leads/${id}`, { status });
    notify(`Lead updated to ${status}`);
    refreshData();
  }

  async function submitWatchman(e) {
    e.preventDefault();
    const created = await api.post('/partners', watchmanForm);
    notify(`Registered ${created.partnerCode} (${created.verificationScore}/100 pts)`);
    setWatchmanForm({ ...watchmanForm, name: '', phone: '', securityIdKey: '', selfieKey: '' });
    setActiveTab('My Watchmen');
    refreshData();
  }

  async function handleRoleUpload(folder, files, onDone) {
    if (!files || files.length === 0) return;
    const keys = [];
    for (const file of files) {
      const res = await api.uploadFile(folder, file);
      keys.push(res.key);
    }
    onDone(keys);
    notify(`Uploaded ${keys.length} file(s) to S3`);
  }

  async function submitSiteVisit(e) {
    e.preventDefault();
    if (!visitLead) return;
    await api.post(`/leads/${visitLead.id}/site-visits`, {
      feedback: visitFeedback,
      photosCount: visitPhotoKeys.length,
      photos: visitPhotoKeys,
    });
    notify(`Site visit scheduled for ${visitLead.name}`);
    setVisitLead(null);
    setVisitPhotoKeys([]);
    refreshData();
  }

  async function submitLoanDocs(e) {
    e.preventDefault();
    if (!loanLead) return;
    await api.post(`/leads/${loanLead.id}/loan-application`, {
      stage: 'Bank Submitted',
      idProofStatus: 'Verified',
      addressProofStatus: 'Verified',
      incomeProofStatus: 'Verified',
      propertyDocsStatus: 'Verified',
      docs: loanDocs,
    });
    await api.patch(`/leads/${loanLead.id}`, { status: 'Converted' });
    notify(`KYC uploaded & loan submitted for ${loanLead.name}`);
    setLoanLead(null);
    setLoanDocs([]);
    refreshData();
  }

  async function advanceLoanStage(lead) {
    const nextStatus = lead.status === 'Qualified' ? 'Converted' : 'Closed';
    await api.post(`/leads/${lead.id}/loan-application`, {
      stage: nextStatus === 'Converted' ? 'Bank Submitted' : 'Disbursed',
      idProofStatus: 'Verified',
      addressProofStatus: 'Verified',
      incomeProofStatus: 'Verified',
      propertyDocsStatus: 'Verified',
    });
    await api.patch(`/leads/${lead.id}`, { status: nextStatus });
    notify(`Loan stage advanced for ${lead.name}`);
    refreshData();
  }

  async function approveCommission(id) {
    await api.patch(`/commissions/${id}/status`, { status: 'Approved' });
    notify('Commission approved');
    refreshData();
  }

  async function releasePayout(c) {
    await api.post('/commissions/payouts', {
      partnerId: c.partnerId,
      partnerName: c.partnerName,
      amount: c.amount,
      mode: 'UPI',
      commissionIds: [c.id],
    });
    notify(`Paid ${formatINR(c.amount)} to ${c.partnerName}`);
    refreshData();
  }

  async function handleQueueAction(item) {
    if (!item?.actionType || !item?.raw) return;
    if (item.actionType === 'approvePartner') return approvePartner(item.raw.id);
    if (item.actionType === 'qualifyLead') return updateLeadStatus(item.raw.id, 'Qualified');
    if (item.actionType === 'visitModal') return setVisitLead(item.raw);
    if (item.actionType === 'loanModal') return setLoanLead(item.raw);
    if (item.actionType === 'approveCommission') return approveCommission(item.raw.id);
    if (item.actionType === 'payCommission') return releasePayout(item.raw);
  }

  const propertyLeads = leads.filter((l) => l.leadType === 'Property');
  const loanLeads = leads.filter((l) => l.leadType === 'Loan');
  const roleView = buildRoleDashboardView({
    roleKey,
    kpis,
    leads,
    partners,
    commissions,
    payouts,
  });

  const filteredPartners =
    activeTab === 'Pending Verifications'
      ? partners.filter((p) => p.status !== 'Active')
      : partners;

  const fieldExecs = users.filter((u) => String(u.role || '').includes('MARKETING'));
  const visibleFieldExecs = fieldExecs.length ? fieldExecs : users;

  const filteredLeads = (() => {
    if (roleKey === 'property') {
      if (activeTab === 'Site Visits') {
        return propertyLeads.filter((l) => l.status === 'Visit Scheduled' || l.status === 'Negotiation');
      }
      if (activeTab === 'Closed Deals') {
        return propertyLeads.filter((l) => l.status === 'Closed' || l.status === 'Converted');
      }
      return propertyLeads;
    }
    if (roleKey === 'loan') {
      if (activeTab === 'Disbursed / Sanctioned') {
        return loanLeads.filter((l) => l.status === 'Closed' || l.status === 'Converted');
      }
      return loanLeads.filter((l) => l.status !== 'Closed');
    }
    if (activeTab === 'New & Follow-up Leads') {
      return leads.filter((l) => !['Qualified', 'Converted', 'Closed', 'Duplicate', 'Rejected', 'Lost'].includes(l.status));
    }
    if (activeTab === 'Qualified Leads') {
      return leads.filter((l) => ['Qualified', 'Converted', 'Closed'].includes(l.status));
    }
    return leads;
  })();

  const filteredCommissions =
    activeTab === 'Pending Approvals'
      ? commissions.filter((c) => c.status !== 'Paid')
      : activeTab === 'Payout History'
        ? commissions.filter((c) => c.status === 'Paid')
        : commissions;

  return (
    <Layout title={meta.title} subtitle={meta.subtitle}>
      <ToastBanner message={toast} />

      <ExecutiveHero
        icon={meta.icon}
        badge={meta.badge}
        title={meta.title}
        subtitle={meta.subtitle}
        stats={roleView.heroStats}
      />

      {/* Role KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        {roleView.kpiCards.map((card) => (
          <KpiCard
            key={card.title}
            title={card.title}
            value={card.value}
            icon={card.icon}
            tone={card.tone}
          />
        ))}
      </div>

      {/* Role Sub-Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2 mb-5 shadow-sm flex flex-wrap gap-1.5">
        {meta.tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === tab
                ? 'bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
            <CardHeader
              icon={BarChart3}
              iconTone="blue"
              title={roleView.chartTitle}
              subtitle={roleView.chartSubtitle}
            />
            <div className="h-56 [&_*]:outline-none">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roleView.chartData} margin={{ top: 14, right: 14, left: -4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10.5, fill: '#64748b', fontWeight: 600 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, (dataMax) => Math.max(4, Math.ceil(dataMax * 1.15))]}
                    tickFormatter={roleView.yTickFormatter}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc', radius: 10 }}
                    formatter={(val) => (roleView.valueFormatter ? roleView.valueFormatter(val) : val)}
                    contentStyle={{
                      borderRadius: 12,
                      border: 'none',
                      boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="value" radius={[10, 10, 4, 4]} maxBarSize={44}>
                    {roleView.chartData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color || ROLE_BAR_COLORS[idx % ROLE_BAR_COLORS.length]}
                        stroke="none"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3">
              {roleView.chartData.map((item, idx) => (
                <div
                  key={item.name}
                  className="rounded-xl bg-slate-50/90 px-2.5 py-2 flex items-center justify-between gap-1.5 text-[11px]"
                >
                  <span className="flex items-center gap-1.5 font-semibold text-slate-600 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color || ROLE_BAR_COLORS[idx % ROLE_BAR_COLORS.length] }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="font-extrabold text-slate-900 shrink-0">
                    {roleView.valueFormatter ? roleView.valueFormatter(item.value) : item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm text-xs">
            <CardHeader
              icon={Users}
              iconTone="purple"
              title={roleView.queueTitle}
              subtitle={roleView.queueSubtitle}
              pill={roleView.queuePill}
            />
            <div className="space-y-2.5">
              {roleView.queueItems.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50/80 text-center text-slate-400 font-medium">
                  {roleView.emptyQueueText}
                </div>
              ) : (
                roleView.queueItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-slate-50/90 flex items-center justify-between gap-2.5 transition-shadow hover:shadow-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.badge && <StatusBadge status={item.badge} />}
                      {item.actionLabel && (
                        <button
                          onClick={() => handleQueueAction(item)}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] whitespace-nowrap transition"
                        >
                          {item.actionLabel}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Marketing Executive: Register Watchman */}
      {activeTab === 'Register Watchman' && (
        <form
          onSubmit={submitWatchman}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 max-w-xl space-y-3 text-xs shadow-sm"
        >
          <CardHeader
            icon={UserPlus}
            iconTone="green"
            title="Register New Watchman Partner"
            subtitle="Onboard security guard with S3 Security ID & Selfie"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Full Name *</label>
              <input
                required
                value={watchmanForm.name}
                onChange={(e) => setWatchmanForm({ ...watchmanForm, name: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Mobile *</label>
              <input
                required
                value={watchmanForm.phone}
                onChange={(e) => setWatchmanForm({ ...watchmanForm, phone: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Society</label>
              <input
                value={watchmanForm.societyName}
                onChange={(e) => setWatchmanForm({ ...watchmanForm, societyName: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Building / Wing</label>
              <input
                value={watchmanForm.buildingWing}
                onChange={(e) => setWatchmanForm({ ...watchmanForm, buildingWing: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block font-semibold mb-1">Security ID Photo (S3)</label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) =>
                  handleRoleUpload('partners/security-id', Array.from(e.target.files || []), (keys) =>
                    setWatchmanForm((prev) => ({
                      ...prev,
                      securityIdKey: keys[0] || '',
                      securityIdUploaded: true,
                    })),
                  )
                }
                className="w-full text-[11px]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Watchman Selfie (S3)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleRoleUpload('partners/selfie', Array.from(e.target.files || []), (keys) =>
                    setWatchmanForm((prev) => ({
                      ...prev,
                      selfieKey: keys[0] || '',
                      selfieUploaded: true,
                    })),
                  )
                }
                className="w-full text-[11px]"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] text-white font-bold inline-flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" /> Submit Watchman Registration
          </button>
        </form>
      )}

      {/* Partner Tables (Ops / Marketing) */}
      {(activeTab === 'Pending Verifications' ||
        activeTab === 'Watchmen Network' ||
        activeTab === 'My Watchmen') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="p-5 pb-0">
            <CardHeader
              icon={Handshake}
              iconTone="green"
              title={activeTab}
              pill={`Total ${filteredPartners.length}`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Partner ID</th>
                  <th className="px-4 py-3 font-bold">Name</th>
                  <th className="px-4 py-3 font-bold">Society</th>
                  <th className="px-4 py-3 font-bold">Score & Tier</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPartners.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No partners matching {activeTab}.
                    </td>
                  </tr>
                ) : (
                  filteredPartners.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-blue-600 whitespace-nowrap">
                        {p.partnerCode}
                      </td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">{p.name}</td>
                      <td className="px-4 py-3">{p.societyName || '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {p.verificationScore}/100 ({p.tier})
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {p.status !== 'Active' && (
                          <button
                            onClick={() => approvePartner(p.id)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                          >
                            Approve Partner
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Field Executives Tab (Marketing Manager) */}
      {activeTab === 'Field Executives' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="p-5 pb-0">
            <CardHeader
              icon={Users}
              iconTone="blue"
              title="Field Marketing Team"
              pill={`Total ${visibleFieldExecs.length}`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Executive</th>
                  <th className="px-4 py-3 font-bold">Role</th>
                  <th className="px-4 py-3 font-bold">Assigned Area</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleFieldExecs.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{u.name}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-600">
                      {u.role}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{u.assignedArea || 'All Mumbai'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.status || 'Active'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Leads Tables (Telecaller / Property / Loan / Ops) */}
      {(activeTab.includes('Leads') ||
        activeTab === 'Site Visits' ||
        activeTab === 'Closed Deals' ||
        activeTab === 'Applications' ||
        activeTab === 'Disbursed / Sanctioned') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="p-5 pb-0">
            <CardHeader
              icon={Users}
              iconTone="blue"
              title={activeTab}
              pill={`Total ${filteredLeads.length}`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Lead ID</th>
                  <th className="px-4 py-3 font-bold">Customer</th>
                  <th className="px-4 py-3 font-bold">Type</th>
                  <th className="px-4 py-3 font-bold">Society</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold text-right">Next Step</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No leads in {activeTab} yet.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-blue-600 whitespace-nowrap">
                        {l.leadCode}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold">{l.name}</div>
                        <div className="text-[11px] text-slate-400">{l.phone}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{l.leadType}</td>
                      <td className="px-4 py-3">{l.societyName || '—'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={l.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1.5">
                          {roleKey === 'telecaller' && l.status !== 'Qualified' && (
                            <button
                              onClick={() => updateLeadStatus(l.id, 'Qualified')}
                              className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold inline-flex items-center gap-1"
                            >
                              <PhoneCall className="w-3 h-3" /> Qualify
                            </button>
                          )}
                          {roleKey === 'property' && (
                            <>
                              <button
                                onClick={() => setVisitLead(l)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold"
                              >
                                Schedule Visit
                              </button>
                              {l.status !== 'Closed' && (
                                <button
                                  onClick={() => updateLeadStatus(l.id, 'Closed')}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                                >
                                  Close Deal
                                </button>
                              )}
                            </>
                          )}
                          {roleKey === 'loan' && l.status !== 'Closed' && (
                            <>
                              <button
                                onClick={() => setLoanLead(l)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold inline-flex items-center gap-1"
                              >
                                <Upload className="w-3 h-3" /> KYC Docs
                              </button>
                              <button
                                onClick={() => advanceLoanStage(l)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                              >
                                Advance Stage
                              </button>
                            </>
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
      )}

      {/* Commissions & Payouts (Accounts / Marketing Exec) */}
      {(activeTab === 'Pending Approvals' ||
        activeTab === 'Payout History' ||
        activeTab === 'Commissions') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="p-5 pb-0">
            <CardHeader
              icon={HandCoins}
              iconTone="purple"
              title={activeTab}
              pill={`Total ${filteredCommissions.length}`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Partner</th>
                  <th className="px-4 py-3 font-bold">Deal</th>
                  <th className="px-4 py-3 font-bold">Amount</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCommissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No records in {activeTab}.
                    </td>
                  </tr>
                ) : (
                  filteredCommissions.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold whitespace-nowrap">{c.partnerName}</td>
                      <td className="px-4 py-3">{c.dealName}</td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">{formatINR(c.amount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {c.status === 'Pending' && (
                          <button
                            onClick={() => approveCommission(c.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold inline-flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                        )}
                        {c.status === 'Approved' && (
                          <button
                            onClick={() => releasePayout(c)}
                            className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold inline-flex items-center gap-1"
                          >
                            <IndianRupee className="w-3 h-3" /> Pay UPI
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bot Flows Tab */}
      {activeTab === 'Bot Flows' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-3 text-xs shadow-sm">
          <CardHeader
            icon={Bot}
            iconTone="purple"
            title="Configured WhatsApp Flows"
            subtitle="Open visual builder to edit steps"
            right={
              <Link
                to="/bot-builder"
                className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold inline-flex items-center gap-1.5"
              >
                <Bot className="w-3.5 h-3.5" /> Open 3-Panel Builder
              </Link>
            }
          />
          {flows.map((f) => (
            <div key={f.id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex justify-between items-center">
              <div>
                <div className="font-bold text-slate-900">{f.name}</div>
                <div className="text-slate-500">
                  {f.flowType} • Version {f.version}
                </div>
              </div>
              <StatusBadge status={f.status} />
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(visitLead)}
        onClose={() => setVisitLead(null)}
        title={`Schedule Site Visit — ${visitLead?.name || ''}`}
      >
        <form onSubmit={submitSiteVisit} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Visit Notes / Time</label>
            <textarea
              rows={3}
              value={visitFeedback}
              onChange={(e) => setVisitFeedback(e.target.value)}
              className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Upload Property Photos (S3)</label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) =>
                handleRoleUpload('property/visits', Array.from(e.target.files || []), (keys) =>
                  setVisitPhotoKeys((prev) => [...prev, ...keys]),
                )
              }
              className="w-full text-[11px]"
            />
            {visitPhotoKeys.length > 0 && (
              <div className="text-[11px] font-bold text-emerald-700 mt-1">
                {visitPhotoKeys.length} photo(s) uploaded to S3
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setVisitLead(null)}
              className="px-4 py-2 rounded-xl border border-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] text-white font-bold shadow-md"
            >
              Confirm Visit
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(loanLead)}
        onClose={() => setLoanLead(null)}
        title={`Upload Loan KYC Docs — ${loanLead?.name || ''}`}
      >
        <form onSubmit={submitLoanDocs} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">
              Upload ID / Address / Income / Property Docs (S3)
            </label>
            <input
              type="file"
              multiple
              accept="image/*,.pdf"
              onChange={(e) =>
                handleRoleUpload('loan/kyc', Array.from(e.target.files || []), (keys) =>
                  setLoanDocs((prev) => [...prev, ...keys]),
                )
              }
              className="w-full text-[11px]"
            />
            {loanDocs.length > 0 && (
              <div className="text-[11px] font-bold text-emerald-700 mt-1">
                {loanDocs.length} KYC file(s) uploaded to S3
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLoanLead(null)}
              className="px-4 py-2 rounded-xl border border-slate-200"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold shadow-md">
              Submit Bank KYC
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
