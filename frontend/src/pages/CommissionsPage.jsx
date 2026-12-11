import React, { useEffect, useState } from 'react';
import { Check, Filter, HandCoins, IndianRupee, Plus, XCircle } from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, KpiCard, Modal, StatusBadge, ToastBanner, formatINR } from '../components/Ui';
import { api } from '../lib/api';

export default function CommissionsPage() {
  const [commissions, setCommissions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({
    partnerName: 'Ramesh Yadav',
    dealName: '',
    dealType: 'Property Sale',
    dealValue: 5000000,
    ratePercent: 1,
    status: 'Pending',
  });

  async function load() {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    const [cList, pList] = await Promise.all([
      api.get(`/commissions?${params.toString()}`),
      api.get('/commissions/payouts').catch(() => []),
    ]);
    setCommissions(Array.isArray(cList) ? cList : []);
    setPayouts(Array.isArray(pList) ? pList : []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [statusFilter, search]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  async function handleAdd(e) {
    e.preventDefault();
    await api.post('/commissions', form);
    setModalOpen(false);
    notify('Commission entry created');
    await load();
  }

  async function handleStatus(id, status) {
    await api.patch(`/commissions/${id}/status`, { status });
    notify(`Commission marked ${status}`);
    await load();
  }

  async function handlePayOut(item) {
    await api.post('/commissions/payouts', {
      partnerId: item.partnerId,
      partnerName: item.partnerName,
      amount: item.amount,
      mode: 'UPI',
      commissionIds: [item.id],
    });
    notify(`Paid ${formatINR(item.amount)} via UPI`);
    await load();
  }

  const totalAmt = commissions.reduce((s, c) => s + Number(c.amount || 0), 0);
  const paidAmt = commissions
    .filter((c) => c.status === 'Paid')
    .reduce((s, c) => s + Number(c.amount || 0), 0);
  const pendingAmt = commissions
    .filter((c) => c.status === 'Pending' || c.status === 'Approved')
    .reduce((s, c) => s + Number(c.amount || 0), 0);

  return (
    <Layout
      title="Commissions & Payouts"
      subtitle="Automated slab calculation, manager approvals & UPI/NEFT release"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <ToastBanner message={toast} />

      <ExecutiveHero
        icon={HandCoins}
        badge="Finance"
        title="Commission & Payout Engine"
        subtitle="Approve partner earnings and release UPI / NEFT settlements"
        stats={[
          { label: 'Entries', value: commissions.length },
          { label: 'Payouts', value: payouts.length },
          { label: 'Paid', value: formatINR(paidAmt) },
        ]}
        actions={
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white text-[#0c234d] hover:bg-blue-50 text-xs font-extrabold flex items-center gap-1.5 shadow-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add Commission
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <KpiCard title="Total Commissions" value={formatINR(totalAmt)} tone="blue" />
        <KpiCard title="Paid Out" value={formatINR(paidAmt)} tone="green" />
        <KpiCard title="Pending / Approved" value={formatINR(pendingAmt)} tone="amber" />
        <KpiCard title="Payout Transactions" value={payouts.length} tone="purple" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 shadow-sm flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Filter className="w-3.5 h-3.5 text-blue-600" /> Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Paid">Paid</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search partner or deal..."
          className="rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-xs w-full sm:w-64 outline-none focus:border-blue-500"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden mb-6">
        <div className="p-5 pb-0">
          <CardHeader
            icon={HandCoins}
            iconTone="purple"
            title="Commission Ledger"
            subtitle="Approve pending commissions or release UPI payouts"
            pill={`Total ${commissions.length}`}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3 font-bold">Partner</th>
                <th className="px-4 py-3 font-bold">Deal & Type</th>
                <th className="px-4 py-3 font-bold">Deal Value</th>
                <th className="px-4 py-3 font-bold">Rate</th>
                <th className="px-4 py-3 font-bold">Commission</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {commissions.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                    {c.partnerName}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-700">{c.dealName}</div>
                    <div className="text-[11px] text-slate-400">{c.dealType}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatINR(c.dealValue)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{c.ratePercent}%</td>
                  <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                    {formatINR(c.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      {c.status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleStatus(c.id, 'Approved')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 inline-flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => handleStatus(c.id, 'Rejected')}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold hover:bg-rose-100 inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        </>
                      )}
                      {c.status === 'Approved' && (
                        <button
                          onClick={() => handlePayOut(c)}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 inline-flex items-center gap-1"
                        >
                          <IndianRupee className="w-3 h-3" /> Release UPI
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

      {/* Add Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Commission">
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Partner Name *</label>
            <input
              required
              value={form.partnerName}
              onChange={(e) => setForm({ ...form, partnerName: e.target.value })}
              className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Deal Name *</label>
            <input
              required
              value={form.dealName}
              onChange={(e) => setForm({ ...form, dealName: e.target.value })}
              placeholder="e.g., Lodha Aqua 2BHK Sale"
              className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Deal Type</label>
              <select
                value={form.dealType}
                onChange={(e) => {
                  const dt = e.target.value;
                  const r = dt === 'Property Rental' ? 50 : dt === 'Home Loan' ? 0.5 : 1;
                  setForm({ ...form, dealType: dt, ratePercent: r });
                }}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                <option value="Property Sale">Property Sale</option>
                <option value="Property Rental">Property Rental</option>
                <option value="Home Loan">Home Loan</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Deal Value (₹)</label>
              <input
                type="number"
                value={form.dealValue}
                onChange={(e) => setForm({ ...form, dealValue: Number(e.target.value) })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Rate (%)</label>
              <input
                type="number"
                step="0.25"
                value={form.ratePercent}
                onChange={(e) => setForm({ ...form, ratePercent: Number(e.target.value) })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50 font-bold text-blue-700 flex justify-between">
            <span>Calculated Commission:</span>
            <span>{formatINR((form.dealValue * form.ratePercent) / 100)}</span>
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
              Create Commission
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
