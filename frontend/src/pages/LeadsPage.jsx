import React, { useEffect, useState } from 'react';
import { Eye, Filter, Pencil, Plus, Trash2, Users } from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, KpiCard, Modal, StatusBadge, ToastBanner } from '../components/Ui';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../lib/api';

const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Callback',
  'Qualified',
  'Visit Scheduled',
  'Negotiation',
  'Agreement',
  'Converted',
  'Closed',
  'Pending',
  'Lost',
  'Duplicate',
];

export default function LeadsPage() {
  const { t } = useLanguage();
  const [leads, setLeads] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewLead, setViewLead] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    leadType: 'Property',
    source: 'Website',
    status: 'New',
    societyName: '',
    flatWing: '',
    notes: '',
  });
  const [toast, setToast] = useState('');

  async function loadLeads() {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (sourceFilter) params.set('source', sourceFilter);
    if (search.trim()) params.set('search', search.trim());
    const data = await api.get(`/leads?${params.toString()}`);
    setLeads(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    loadLeads().catch(() => {});
  }, [statusFilter, sourceFilter, search]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  function openCreate() {
    setEditing(null);
    setForm({
      name: '',
      phone: '',
      email: '',
      leadType: 'Property',
      source: 'Website',
      status: 'New',
      societyName: '',
      flatWing: '',
      notes: '',
    });
    setModalOpen(true);
  }

  function openEdit(lead) {
    setEditing(lead);
    setForm({
      name: lead.name || '',
      phone: lead.phone || '',
      email: lead.email || '',
      leadType: lead.leadType || 'Property',
      source: lead.source || 'Website',
      status: lead.status || 'New',
      societyName: lead.societyName || '',
      flatWing: lead.flatWing || '',
      notes: lead.notes || '',
    });
    setModalOpen(true);
  }

  async function openView(id) {
    const details = await api.get(`/leads/${id}`);
    setViewLead(details);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (editing) {
      await api.patch(`/leads/${editing.id}`, form);
      notify(`Updated ${form.name}`);
    } else {
      const created = await api.post('/leads', form);
      notify(
        created.isDuplicate
          ? `Lead ${created.leadCode} flagged as Possible Duplicate`
          : `Created ${created.leadCode}`,
      );
    }
    setModalOpen(false);
    await loadLeads();
  }

  async function handleDelete(lead) {
    await api.delete(`/leads/${lead.id}`);
    notify(`Deleted ${lead.name}`);
    await loadLeads();
  }

  const qualifiedCount = leads.filter((l) => l.status === 'Qualified').length;
  const convertedCount = leads.filter((l) => l.status === 'Converted' || l.status === 'Closed').length;

  return (
    <Layout
      title="Leads Management"
      subtitle="Duplicate detection, telecaller auto-assignment & activity timeline"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <ToastBanner message={toast} />

      <ExecutiveHero
        icon={Users}
        badge="Pipeline"
        title="Property & Loan Leads"
        subtitle="Track duplicate checks, telecaller verification & executive assignments"
        stats={[
          { label: 'Total', value: leads.length },
          { label: 'Qualified', value: qualifiedCount },
          { label: 'Closed', value: convertedCount },
        ]}
        actions={
          <button
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-white text-[#0c234d] hover:bg-blue-50 text-xs font-extrabold flex items-center gap-1.5 shadow-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> {t('addNewLead').replace('+ ', '')}
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <KpiCard title="Total Leads" value={leads.length} tone="blue" />
        <KpiCard title="Qualified" value={qualifiedCount} tone="green" />
        <KpiCard
          title="Pending / New"
          value={leads.filter((l) => l.status === 'New' || l.status === 'Pending').length}
          tone="amber"
        />
        <KpiCard title="Converted / Closed" value={convertedCount} tone="purple" />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 shadow-sm flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 mr-1">
            <Filter className="w-3.5 h-3.5 text-blue-600" /> Filters:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Status</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Sources</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Website">Website</option>
            <option value="Referral">Referral</option>
            <option value="Social Media">Social Media</option>
          </select>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, lead code..."
          className="rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-xs w-full sm:w-64 outline-none focus:border-blue-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 pb-0">
          <CardHeader
            icon={Users}
            iconTone="blue"
            title="Leads Directory"
            subtitle="Click eye icon to view complete CRM activity timeline"
            pill={`Total ${leads.length}`}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3 font-bold">Lead ID</th>
                <th className="px-4 py-3 font-bold">Customer</th>
                <th className="px-4 py-3 font-bold">Phone</th>
                <th className="px-4 py-3 font-bold">Type & Society</th>
                <th className="px-4 py-3 font-bold">Source</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-blue-600 whitespace-nowrap">
                    {lead.leadCode}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{lead.name}</div>
                    <div className="text-[11px] text-slate-400">{lead.email || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{lead.phone}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-700">{lead.leadType}</div>
                    <div className="text-[11px] text-slate-400">
                      {lead.societyName ? `${lead.societyName} ${lead.flatWing || ''}` : '—'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{lead.source}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={lead.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => openView(lead.id)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600"
                        title="View Timeline"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openEdit(lead)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-600"
                        title="Edit Lead"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(lead)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
                        title="Delete Lead"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No leads found matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.leadCode}` : 'Add New Lead'}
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
              <label className="block font-semibold mb-1">Phone *</label>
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
              <label className="block font-semibold mb-1">Email</label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Lead Type</label>
              <select
                value={form.leadType}
                onChange={(e) => setForm({ ...form, leadType: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                <option value="Property">Property</option>
                <option value="Loan">Loan</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Source</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                <option value="Website">Website</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Referral">Referral</option>
                <option value="Social Media">Social Media</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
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
              <label className="block font-semibold mb-1">Flat / Wing</label>
              <input
                value={form.flatWing}
                onChange={(e) => setForm({ ...form, flatWing: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
            />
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
              Save Lead
            </button>
          </div>
        </form>
      </Modal>

      {/* View Timeline Modal */}
      <Modal
        open={Boolean(viewLead)}
        onClose={() => setViewLead(null)}
        title={`Lead Details — ${viewLead?.leadCode || ''}`}
      >
        {viewLead && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200/70 p-3.5 rounded-2xl">
              <div>
                <span className="text-slate-400">Customer:</span>{' '}
                <strong className="text-slate-900">{viewLead.name}</strong>
              </div>
              <div>
                <span className="text-slate-400">Phone:</span> <strong>{viewLead.phone}</strong>
              </div>
              <div>
                <span className="text-slate-400">Status:</span>{' '}
                <StatusBadge status={viewLead.status} />
              </div>
              <div>
                <span className="text-slate-400">Society:</span>{' '}
                <strong>{viewLead.societyName || '—'}</strong>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-800 mb-2">CRM Activity Timeline</h4>
              <div className="space-y-2 border-l-2 border-blue-200 pl-3">
                {(viewLead.activities || []).map((act) => (
                  <div key={act.id} className="bg-slate-50 border border-slate-200/60 rounded-xl p-2.5">
                    <div className="font-bold text-slate-800">
                      {act.action} {act.toStatus ? `→ ${act.toStatus}` : ''}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {act.actorName} • {act.notes || 'Updated'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
