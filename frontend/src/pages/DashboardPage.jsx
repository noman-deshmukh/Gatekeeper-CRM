import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  HandCoins,
  Handshake,
  LayoutDashboard,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, KpiCard, StatusBadge, formatINR } from '../components/Ui';
import { ROLE_LABELS, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../lib/api';

const CHART_SERIES = {
  month: [
    { label: 'Wk 1', leads: 48, partners: 18 },
    { label: 'Wk 2', leads: 85, partners: 29 },
    { label: 'Wk 3', leads: 122, partners: 44 },
    { label: 'Wk 4', leads: 168, partners: 62 },
  ],
  last: [
    { label: 'Wk 1', leads: 32, partners: 14 },
    { label: 'Wk 2', leads: 64, partners: 22 },
    { label: 'Wk 3', leads: 95, partners: 34 },
    { label: 'Wk 4', leads: 130, partners: 49 },
  ],
  year: [
    { label: 'Q1', leads: 410, partners: 95 },
    { label: 'Q2', leads: 620, partners: 145 },
    { label: 'Q3', leads: 890, partners: 210 },
    { label: 'Q4', leads: 1180, partners: 285 },
  ],
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [kpis, setKpis] = useState(null);
  const [recentLeads, setRecentLeads] = useState([]);
  const [topPartners, setTopPartners] = useState([]);
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    api.get('/reports/dashboard').then((res) => setKpis(res?.kpis || {})).catch(() => {});
    api.get('/leads').then((res) => Array.isArray(res) && setRecentLeads(res.slice(0, 5))).catch(() => {});
    api.get('/partners').then((res) => Array.isArray(res) && setTopPartners(res.slice(0, 4))).catch(() => {});
  }, []);

  return (
    <Layout
      title={t('dashboard')}
      subtitle={`Welcome back, ${user?.name || 'Admin'}! Here's what's happening today.`}
    >
      <ExecutiveHero
        icon={LayoutDashboard}
        badge={ROLE_LABELS[user?.role] || user?.role || 'Super Admin'}
        title={`Welcome back, ${user?.name || 'Admin'}`}
        subtitle="Real-time overview of leads pipeline, verified watchmen & commission payouts"
        stats={[
          { label: 'Leads', value: kpis?.totalLeads ?? 0 },
          { label: 'Partners', value: kpis?.activePartners ?? 0 },
          { label: 'Converted', value: `${kpis?.conversionRate ?? 0}%` },
        ]}
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard
          title={t('totalLeads')}
          value={kpis?.totalLeads ?? '—'}
          trend={`↑ ${kpis?.propertyLeads ?? 0} Property • ${kpis?.loanLeads ?? 0} Loan`}
          icon={Users}
          tone="blue"
        />
        <KpiCard
          title={t('totalPartners')}
          value={kpis?.totalPartners ?? '—'}
          trend={`↑ ${kpis?.activePartners ?? 0} Active • ${kpis?.pendingPartners ?? 0} Pending`}
          icon={Handshake}
          tone="green"
        />
        <KpiCard
          title={t('totalCommissions')}
          value={formatINR((kpis?.commissionPaid || 0) + (kpis?.commissionPending || 0))}
          trend={`Paid: ${formatINR(kpis?.commissionPaid || 0)}`}
          icon={HandCoins}
          tone="purple"
        />
        <KpiCard
          title={t('conversionRate')}
          value={`${kpis?.conversionRate ?? 0}%`}
          trend={`↑ ${kpis?.convertedLeads ?? 0} Closed/Converted`}
          icon={TrendingUp}
          tone="amber"
        />
      </div>

      {/* Main Row: Chart + Recent Leads */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-6">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <CardHeader
            icon={BarChart3}
            iconTone="blue"
            title="Performance Overview"
            subtitle="Leads & Watchman Partner growth"
            right={
              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-[11px] font-semibold">
                {[
                  { key: 'month', label: 'Month' },
                  { key: 'last', label: 'Last' },
                  { key: 'year', label: 'Year' },
                ].map((btn) => (
                  <button
                    key={btn.key}
                    onClick={() => setPeriod(btn.key)}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      period === btn.key
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            }
          />

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={CHART_SERIES[period]}>
                <defs>
                  <linearGradient id="leadFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0b63f3" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0b63f3" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="partnerFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="leads"
                  name="Leads"
                  stroke="#0b63f3"
                  strokeWidth={2.5}
                  fill="url(#leadFill)"
                />
                <Area
                  type="monotone"
                  dataKey="partners"
                  name="Partners"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#partnerFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <CardHeader
            icon={Users}
            iconTone="purple"
            title="Recent Leads"
            subtitle="Latest incoming enquiries"
            right={
              <Link to="/leads" className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-100">
                  <th className="pb-2.5 font-semibold">Name</th>
                  <th className="pb-2.5 font-semibold">Type</th>
                  <th className="pb-2.5 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5">
                      <div className="font-bold text-slate-800">{lead.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{lead.leadCode}</div>
                    </td>
                    <td className="py-2.5 text-slate-600 whitespace-nowrap">{lead.leadType}</td>
                    <td className="py-2.5 text-right">
                      <StatusBadge status={lead.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Row: Quick Actions + Top Partners */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <CardHeader
            icon={Zap}
            iconTone="amber"
            title="Quick Actions"
            subtitle="Jump straight to frequent workflows"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Add Lead', to: '/add-lead', icon: UserPlus, cls: 'from-blue-600 to-blue-500' },
              { label: 'Partners', to: '/partners', icon: Handshake, cls: 'from-emerald-600 to-emerald-500' },
              { label: 'View Reports', to: '/reports', icon: BarChart3, cls: 'from-violet-600 to-violet-500' },
              { label: 'Manage Users', to: '/users', icon: ShieldCheck, cls: 'from-orange-500 to-amber-500' },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  onClick={() => navigate(act.to)}
                  className={`rounded-2xl bg-gradient-to-br ${act.cls} text-white p-4 flex flex-col items-center justify-center gap-2 font-bold text-xs shadow-md hover:opacity-95 transition`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{act.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <CardHeader
            icon={Handshake}
            iconTone="green"
            title="Top Watchman Partners"
            subtitle="Verified earners by tier"
            right={
              <Link to="/partners" className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
          <div className="space-y-2.5">
            {topPartners.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 truncate">{p.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {p.partnerCode} • {p.verificationScore}/100 pts ({p.tier})
                  </div>
                </div>
                <div className="text-xs font-extrabold text-emerald-700 whitespace-nowrap">
                  {formatINR(p.totalCommission)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
