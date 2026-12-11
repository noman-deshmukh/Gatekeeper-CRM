import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CalendarCheck,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Handshake,
  IndianRupee,
  MapPin,
  PieChart as PieChartIcon,
  Table as TableIcon,
  Wallet,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Layout from '../components/Layout';
import { KpiCard, StatusBadge, formatINR } from '../components/Ui';
import { api } from '../lib/api';

const PIE_COLORS = ['#8b5cf6', '#f59e0b', '#64748b', '#f97316'];
const SOURCE_COLORS = ['#10b981', '#0b63f3', '#8b5cf6', '#f59e0b'];

const CHART_TOOLTIP_STYLE = {
  borderRadius: 12,
  border: 'none',
  boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
  fontSize: 12,
};

const SOURCE_META = {
  WhatsApp: {
    bg: 'bg-emerald-50/90',
    text: 'text-emerald-700',
    badge: 'bg-emerald-100/80 text-emerald-700',
    sub: 'Bot flows & QR scans',
  },
  Website: {
    bg: 'bg-blue-50/90',
    text: 'text-blue-700',
    badge: 'bg-blue-100/80 text-blue-700',
    sub: 'Organic & portal forms',
  },
  Referral: {
    bg: 'bg-violet-50/90',
    text: 'text-violet-700',
    badge: 'bg-violet-100/80 text-violet-700',
    sub: 'Watchman & client refs',
  },
  'Social Media': {
    bg: 'bg-amber-50/90',
    text: 'text-amber-700',
    badge: 'bg-amber-100/80 text-amber-700',
    sub: 'Ads & social campaigns',
  },
};

const TIER_META = {
  Platinum: {
    bg: 'bg-violet-50/90',
    text: 'text-violet-700',
    badge: 'bg-violet-100/80 text-violet-700',
    sub: '81–100 pts • Family Mediclaim',
  },
  Gold: {
    bg: 'bg-amber-50/90',
    text: 'text-amber-700',
    badge: 'bg-amber-100/80 text-amber-700',
    sub: '61–80 pts • Insurance',
  },
  Silver: {
    bg: 'bg-slate-100/90',
    text: 'text-slate-700',
    badge: 'bg-slate-200/80 text-slate-700',
    sub: '41–60 pts • Grocery Coupon',
  },
  Bronze: {
    bg: 'bg-orange-50/90',
    text: 'text-orange-700',
    badge: 'bg-orange-100/80 text-orange-700',
    sub: '0–40 pts • Recharge Voucher',
  },
};

function computePercentages(counts) {
  const sum = counts.reduce((acc, n) => acc + n, 0);
  if (!sum) return counts.map(() => 0);
  const exact = counts.map((c) => (c / sum) * 100);
  const floored = exact.map((x) => Math.floor(x));
  const remainder = 100 - floored.reduce((acc, n) => acc + n, 0);
  const order = exact
    .map((x, idx) => ({ idx, frac: x - floored[idx] }))
    .filter(({ idx }) => counts[idx] > 0)
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < remainder && i < order.length; i++) {
    floored[order[i].idx] += 1;
  }
  return floored;
}

function BreakdownCards({ items, colors, metaMap, valueKey = 'value' }) {
  const counts = items.map((item) => item[valueKey] ?? 0);
  const pcts = computePercentages(counts);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3">
      {items.map((item, idx) => {
        const count = counts[idx];
        const color = colors[idx % colors.length];
        const pct = pcts[idx];
        const meta = metaMap[item.name] || {
          bg: 'bg-slate-50/90',
          text: 'text-slate-700',
          badge: 'bg-slate-200/80 text-slate-700',
          sub: 'Breakdown',
        };
        return (
          <div
            key={item.name}
            className={`rounded-2xl ${meta.bg} p-3 transition-shadow hover:shadow-sm`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                <div className="min-w-0">
                  <div className={`text-xs font-extrabold ${meta.text} truncate`}>
                    {item.name}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500 truncate">
                    {meta.sub}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-sm font-extrabold text-slate-900">{count}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${meta.badge}`}>
                  {pct}%
                </span>
              </div>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ReportsPage() {
  const [kpis, setKpis] = useState({});
  const [leads, setLeads] = useState([]);
  const [partners, setPartners] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [dataset, setDataset] = useState('leads');
  const [toast, setToast] = useState('');

  useEffect(() => {
    api.get('/reports/dashboard').then((r) => setKpis(r?.kpis || {})).catch(() => {});
    api.get('/leads').then((d) => Array.isArray(d) && setLeads(d)).catch(() => {});
    api.get('/partners').then((d) => Array.isArray(d) && setPartners(d)).catch(() => {});
    api.get('/commissions').then((d) => Array.isArray(d) && setCommissions(d)).catch(() => {});
  }, []);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  const sourceCounts = ['WhatsApp', 'Website', 'Referral', 'Social Media'].map((src) => ({
    name: src,
    count: leads.filter((l) => l.source === src).length,
  }));

  const tierCounts = ['Platinum', 'Gold', 'Silver', 'Bronze'].map((tier) => ({
    name: tier,
    value: partners.filter((p) => p.tier === tier).length || 0,
  }));

  function getExportTableData() {
    if (dataset === 'partners') {
      return {
        title: 'Watchman Partners Report',
        headers: ['Partner Code', 'Name', 'Phone', 'Society', 'Score', 'Tier', 'Status'],
        rows: partners.map((p) => [
          p.partnerCode,
          p.name,
          p.phone,
          p.societyName || '-',
          `${p.verificationScore}/100`,
          p.tier,
          p.status,
        ]),
      };
    }
    if (dataset === 'commissions') {
      return {
        title: 'Commissions & Payouts Report',
        headers: ['Partner', 'Deal', 'Type', 'Deal Value', 'Rate %', 'Amount', 'Status'],
        rows: commissions.map((c) => [
          c.partnerName,
          c.dealName,
          c.dealType,
          c.dealValue,
          `${c.ratePercent}%`,
          c.amount,
          c.status,
        ]),
      };
    }
    return {
      title: 'Leads Pipeline Report',
      headers: ['Lead Code', 'Type', 'Name', 'Phone', 'Source', 'Society', 'Status'],
      rows: leads.map((l) => [
        l.leadCode,
        l.leadType,
        l.name,
        l.phone,
        l.source,
        l.societyName || '-',
        l.status,
      ]),
    };
  }

  async function handleExportCsv() {
    await api.downloadCsv(`/reports/export?type=${dataset}`, `gatekeeper-${dataset}-report.csv`);
    notify(`Downloaded gatekeeper-${dataset}-report.csv`);
  }

  function exportExcel() {
    const { title, headers, rows } = getExportTableData();
    const sheetData = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31));
    XLSX.writeFile(wb, `gatekeeper-${dataset}-report.xlsx`);
    notify(`Downloaded gatekeeper-${dataset}-report.xlsx`);
  }

  function exportPdf() {
    const { title, headers, rows } = getExportTableData();
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text(`Gatekeeper Network CRM — ${title}`, 14, 16);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 23);
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 28,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [11, 99, 243] },
    });
    doc.save(`gatekeeper-${dataset}-report.pdf`);
    notify(`Downloaded gatekeeper-${dataset}-report.pdf`);
  }

  const previewData = getExportTableData();
  const datasets = [
    { key: 'leads', label: 'Leads', count: leads.length },
    { key: 'partners', label: 'Partners', count: partners.length },
    { key: 'commissions', label: 'Commissions', count: commissions.length },
  ];

  return (
    <Layout
      title="Reports & Export"
      subtitle="Performance analytics, live dataset preview & PDF / Excel / CSV downloads"
    >
      {toast && (
        <div className="mb-5 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-2 shadow-lg">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Executive Export Studio Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#071a3d] via-[#0c275a] to-[#11429a] text-white p-5 sm:p-6 mb-6 shadow-lg shadow-blue-950/15 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-sky-400/15 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300 mb-1.5">
              Select Export Dataset
            </div>
            <div className="grid grid-cols-[auto_auto_1fr] sm:flex gap-1.5 sm:gap-2">
              {datasets.map((d) => (
                <button
                  key={d.key}
                  onClick={() => setDataset(d.key)}
                  className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    dataset === d.key
                      ? 'bg-white text-[#0c234d] shadow-md'
                      : 'bg-white/10 text-blue-100 hover:bg-white/20 border border-white/15'
                  }`}
                >
                  <span className="truncate">{d.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      dataset === d.key ? 'bg-blue-100 text-blue-700' : 'bg-white/15 text-white'
                    }`}
                  >
                    {d.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="px-2 sm:px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
            >
              <Download className="w-3.5 h-3.5 shrink-0" /> CSV
            </button>
            <button
              onClick={exportExcel}
              className="px-2 sm:px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 shadow-md whitespace-nowrap transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" /> Excel (XLSX)
            </button>
            <button
              onClick={exportPdf}
              className="px-2 sm:px-4 py-2.5 rounded-xl bg-[#0b63f3] hover:bg-blue-500 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 shadow-md whitespace-nowrap transition"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" /> PDF
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard
          title="Total Deal Revenue"
          value={formatINR(kpis.totalRevenue || 0)}
          icon={IndianRupee}
          tone="blue"
        />
        <KpiCard
          title="Paid Commissions"
          value={formatINR(kpis.commissionPaid || 0)}
          icon={Wallet}
          tone="green"
        />
        <KpiCard
          title="Areas Covered"
          value={kpis.areasCovered ?? 0}
          icon={MapPin}
          tone="purple"
        />
        <KpiCard
          title="Site Visits"
          value={kpis.siteVisits ?? 0}
          icon={CalendarCheck}
          tone="amber"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-sm">Leads by Source</h2>
                <p className="text-[11px] text-slate-400">WhatsApp vs Website & Referrals</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold whitespace-nowrap">
              Total {leads.length}
            </span>
          </div>
          <div className="h-56 [&_*]:outline-none">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceCounts} margin={{ top: 14, right: 16, left: -20, bottom: 0 }}>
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
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc', radius: 10 }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Bar dataKey="count" name="Leads" radius={[10, 10, 4, 4]} maxBarSize={44}>
                  {sourceCounts.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]}
                      stroke="none"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <BreakdownCards
            items={sourceCounts}
            colors={SOURCE_COLORS}
            metaMap={SOURCE_META}
            valueKey="count"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                <PieChartIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-sm">Watchman Partner Tiers</h2>
                <p className="text-[11px] text-slate-400">100-Point Verification breakdown</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1">
              <Handshake className="w-3.5 h-3.5" /> {partners.length}
            </span>
          </div>
          <div className="relative h-56 [&_*]:outline-none">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tierCounts}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={4}
                  cornerRadius={6}
                  stroke="none"
                >
                  {tierCounts.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      stroke="none"
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-slate-900 leading-none">
                {partners.length}
              </span>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-1">
                Partners
              </span>
            </div>
          </div>
          <BreakdownCards
            items={tierCounts}
            colors={PIE_COLORS}
            metaMap={TIER_META}
          />
        </div>
      </div>

      {/* Live Export Preview Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TableIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm">{previewData.title} — Preview</h2>
              <p className="text-[11px] text-slate-400">
                Exact rows included in CSV, Excel, and PDF exports
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold whitespace-nowrap">
            {previewData.rows.length} Rows
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
              <tr>
                {previewData.headers.map((h) => (
                  <th key={h} className="px-4 py-3 font-bold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {previewData.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70">
                  {row.map((cell, cIdx) => {
                    const isStatus = cIdx === row.length - 1;
                    const isCode = cIdx === 0 && (dataset === 'leads' || dataset === 'partners');
                    return (
                      <td key={cIdx} className="px-4 py-3 whitespace-nowrap align-middle">
                        {isStatus ? (
                          <StatusBadge status={cell} />
                        ) : isCode ? (
                          <span className="font-mono font-bold text-blue-600">{cell}</span>
                        ) : (
                          <span className={cIdx === 2 || cIdx === 0 ? 'font-semibold text-slate-800' : 'text-slate-600'}>
                            {typeof cell === 'number' && cIdx >= 3 && dataset === 'commissions'
                              ? formatINR(cell)
                              : cell}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {previewData.rows.length === 0 && (
                <tr>
                  <td colSpan={previewData.headers.length} className="px-4 py-8 text-center text-slate-400">
                    No records found for this dataset.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
