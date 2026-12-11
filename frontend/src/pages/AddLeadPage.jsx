import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Plus, Sparkles, UserPlus } from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, ToastBanner } from '../components/Ui';
import { api } from '../lib/api';

export default function AddLeadPage() {
  const navigate = useNavigate();
  const [societies, setSocieties] = useState([]);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    leadType: 'Property',
    source: 'Website',
    status: 'New',
    societyName: 'Lodha Aqua',
    flatWing: '',
    notes: '',
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/masters/societies').then((res) => Array.isArray(res) && setSocieties(res)).catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const created = await api.post('/leads', form);
    setMsg(`Created ${created.leadCode} (${created.status})`);
    setTimeout(() => navigate('/leads'), 900);
  }

  return (
    <Layout
      title="Add New Lead"
      subtitle="Submit Property or Loan lead with automatic duplicate detection & round-robin assignment"
    >
      <ToastBanner message={msg} />

      <ExecutiveHero
        icon={UserPlus}
        badge="Auto-Assign"
        title="Create Property or Loan Lead"
        subtitle="Automatically checks duplicates and assigns available telecallers"
        actions={
          <button
            onClick={() => navigate('/leads')}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Leads
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4 text-xs"
        >
          <CardHeader
            icon={UserPlus}
            iconTone="blue"
            title="Lead Information"
            subtitle="Fill customer, society & requirement details"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter customer full name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2.5 outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2.5 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="customer@email.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2.5 outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Lead Type *</label>
              <select
                value={form.leadType}
                onChange={(e) => setForm({ ...form, leadType: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
              >
                <option value="Property">Property Lead</option>
                <option value="Loan">Loan Lead</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Society (Master DB)</label>
              <select
                value={form.societyName}
                onChange={(e) => setForm({ ...form, societyName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
              >
                {societies.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.areaName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Wing / Flat</label>
              <input
                value={form.flatWing}
                onChange={(e) => setForm({ ...form, flatWing: e.target.value })}
                placeholder="e.g., B-1204"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2.5 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Requirement details, budget, loan amount..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2.5 outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] hover:opacity-95 text-white font-bold flex items-center justify-center gap-2 shadow-md shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" /> Create Lead
          </button>
        </form>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 h-fit shadow-sm">
          <CardHeader
            icon={Sparkles}
            iconTone="purple"
            title="Lead Automation"
            subtitle="Built-in verification rules"
          />
          <ul className="space-y-2.5 text-xs text-slate-700">
            {[
              'Matching phone numbers or Society + Flat are auto-flagged as Possible Duplicate.',
              'Active Telecallers are automatically assigned in load-balanced Round Robin.',
              'Unique GNL-P-XXXXX or GNL-L-XXXXX tracking IDs are generated automatically.',
            ].map((tip) => (
              <li
                key={tip}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50/80 border border-slate-200/60"
              >
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Layout>
  );
}
