import React, { useEffect, useState } from 'react';
import { Filter, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, KpiCard, Modal, StatusBadge, ToastBanner } from '../components/Ui';
import { BRD_ROLES } from '../lib/roles';
import { api } from '../lib/api';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'TELECALLER',
    department: 'Telecalling',
    assignedArea: 'Mira Road East',
    status: 'Active',
    password: 'gatekeeper123',
  });

  async function load() {
    const params = new URLSearchParams();
    if (roleFilter) params.set('role', roleFilter);
    if (search.trim()) params.set('search', search.trim());
    const data = await api.get(`/users?${params.toString()}`);
    setUsers(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    load().catch(() => {});
  }, [roleFilter, search]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  function openCreate() {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      phone: '',
      role: 'TELECALLER',
      department: 'Telecalling',
      assignedArea: 'Mira Road East',
      status: 'Active',
      password: 'gatekeeper123',
    });
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditing(u);
    setForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      role: u.role || 'TELECALLER',
      department: u.department || '',
      assignedArea: u.assignedArea || '',
      status: u.status || 'Active',
      password: '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (editing) {
      await api.patch(`/users/${editing.id}`, form);
      notify(`Updated ${form.name}`);
    } else {
      await api.post('/users', form);
      notify(`Created ${form.name}`);
    }
    setModalOpen(false);
    await load();
  }

  async function handleDelete(u) {
    await api.delete(`/users/${u.id}`);
    notify(`Deleted ${u.name}`);
    await load();
  }

  const activeCount = users.filter((u) => u.status === 'Active').length;
  const mgrCount = users.filter((u) => u.role?.includes('ADMIN') || u.role?.includes('MANAGER')).length;

  return (
    <Layout
      title="Users & Hierarchy"
      subtitle="Manage internal CRM teams across all 15 BRD roles"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <ToastBanner message={toast} />

      <ExecutiveHero
        icon={ShieldCheck}
        badge="RBAC"
        title="Team & Role Hierarchy"
        subtitle="Control access permissions across Super Admin, Managers, Executives & Accounts"
        stats={[
          { label: 'Users', value: users.length },
          { label: 'Active', value: activeCount },
          { label: 'Admins', value: mgrCount },
        ]}
        actions={
          <button
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-white text-[#0c234d] hover:bg-blue-50 text-xs font-extrabold flex items-center gap-1.5 shadow-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add User
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <KpiCard title="Total Users" value={users.length} tone="blue" />
        <KpiCard title="Active Users" value={activeCount} tone="green" />
        <KpiCard title="Admins & Managers" value={mgrCount} tone="purple" />
        <KpiCard
          title="Invited / Suspended"
          value={users.filter((u) => u.status !== 'Active').length}
          tone="amber"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 shadow-sm flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Filter className="w-3.5 h-3.5 text-blue-600" /> Role:
          </span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold max-w-full"
          >
            <option value="">All Roles</option>
            {BRD_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, department..."
          className="rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-xs w-full sm:w-64 outline-none focus:border-blue-500"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 pb-0">
          <CardHeader
            icon={ShieldCheck}
            iconTone="blue"
            title="Staff Directory"
            subtitle="Role assignments, territories & account status"
            pill={`Total ${users.length}`}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3 font-bold">User</th>
                <th className="px-4 py-3 font-bold">Role</th>
                <th className="px-4 py-3 font-bold">Department & Area</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{u.name}</div>
                    <div className="text-[11px] text-slate-400">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-mono text-[11px] font-bold">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-700">{u.department}</div>
                    <div className="text-[11px] text-slate-400">{u.assignedArea || '—'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => openEdit(u)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create CRM User'}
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
              <label className="block font-semibold mb-1">Email *</label>
              <input
                required
                type="email"
                disabled={Boolean(editing)}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                {BRD_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2"
              >
                <option value="Active">Active</option>
                <option value="Invited">Invited</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Assigned Area</label>
              <input
                value={form.assignedArea}
                onChange={(e) => setForm({ ...form, assignedArea: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
          </div>

          {!editing && (
            <div>
              <label className="block font-semibold mb-1">Initial Password</label>
              <input
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl px-3 py-2"
              />
            </div>
          )}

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
              Save User
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
