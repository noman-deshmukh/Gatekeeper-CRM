import React from 'react';
import { Check, X } from 'lucide-react';

export function formatINR(amount) {
  return `₹${Math.round(Number(amount || 0)).toLocaleString('en-IN')}`;
}

export function KpiCard({ title, value, trend, icon: Icon, tone = 'blue' }) {
  const tones = {
    blue: 'from-[#eef5ff] to-[#e1edff] border-blue-200/70 text-blue-600',
    green: 'from-[#ecfdf5] to-[#dcfce7] border-emerald-200/70 text-emerald-600',
    purple: 'from-[#f5f3ff] to-[#ede9fe] border-violet-200/70 text-violet-600',
    amber: 'from-[#fff7ed] to-[#ffedd5] border-orange-200/70 text-orange-600',
  };

  return (
    <div
      className={`h-full rounded-2xl bg-gradient-to-br ${tones[tone] || tones.blue} border p-3.5 sm:p-5 flex items-center justify-between gap-2 shadow-sm min-w-0`}
    >
      <div className="min-w-0 flex-1">
        <div
          className={`${
            String(value ?? '').length >= 10
              ? 'text-base sm:text-lg xl:text-[17px] 2xl:text-xl'
              : 'text-lg sm:text-xl 2xl:text-[25px]'
          } font-extrabold text-[#111f38] leading-tight whitespace-nowrap truncate`}
        >
          {value}
        </div>
        <div className="text-[11px] sm:text-xs font-semibold text-slate-600 mt-1 break-words">
          {title}
        </div>
        {trend && (
          <div className="text-[10px] sm:text-[11px] font-bold text-emerald-600 mt-1.5 break-words">
            {trend}
          </div>
        )}
      </div>
      {Icon && (
        <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/80 shadow-sm flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    Active: 'bg-emerald-100 text-emerald-700',
    Verified: 'bg-emerald-100 text-emerald-700',
    Paid: 'bg-emerald-100 text-emerald-700',
    Converted: 'bg-emerald-100 text-emerald-700',
    Closed: 'bg-emerald-100 text-emerald-700',
    Sanctioned: 'bg-emerald-100 text-emerald-700',
    Disbursed: 'bg-emerald-100 text-emerald-700',
    Approved: 'bg-blue-100 text-blue-700',
    New: 'bg-sky-100 text-sky-700',
    Contacted: 'bg-teal-100 text-teal-700',
    Qualified: 'bg-violet-100 text-violet-700',
    'Visit Scheduled': 'bg-indigo-100 text-indigo-700',
    Negotiation: 'bg-purple-100 text-purple-700',
    Pending: 'bg-amber-100 text-amber-700',
    'Documents Pending': 'bg-amber-100 text-amber-700',
    Invited: 'bg-amber-100 text-amber-700',
    Duplicate: 'bg-rose-100 text-rose-700',
    Rejected: 'bg-rose-100 text-rose-700',
    Lost: 'bg-rose-100 text-rose-700',
    Suspended: 'bg-rose-100 text-rose-700',
    Inactive: 'bg-slate-200 text-slate-700',
    Platinum: 'bg-violet-100 text-violet-700',
    Gold: 'bg-amber-100 text-amber-700',
    Silver: 'bg-slate-200 text-slate-700',
    Bronze: 'bg-orange-100 text-orange-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${
        styles[status] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {status}
    </span>
  );
}

export function ExecutiveHero({ icon: Icon, badge, title, subtitle, stats = [], actions }) {
  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#071a3d] via-[#0c275a] to-[#11429a] text-white p-5 sm:p-6 mb-6 shadow-lg shadow-blue-950/15 relative overflow-hidden">
      <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-sky-400/15 blur-2xl pointer-events-none" />
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          {Icon && (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#0b63f3] to-[#38bdf8] text-white flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0 border border-white/20">
              <Icon className="w-6 h-6" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">{title}</h2>
              {badge && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[11px] font-bold whitespace-nowrap">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-blue-100/80 mt-1 break-words">{subtitle}</p>
            )}
          </div>
        </div>

        {(stats.length > 0 || actions) && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {stats.length > 0 && (
              <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
                {stats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-2xl bg-white/10 border border-white/15 px-3 py-2 text-center min-w-[74px]"
                  >
                    <div className="text-sm sm:text-base font-extrabold whitespace-nowrap">
                      {st.value}
                    </div>
                    <div className="text-[10px] text-blue-200/80 uppercase font-semibold whitespace-nowrap">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

export function CardHeader({ icon: Icon, iconTone = 'blue', title, subtitle, pill, right }) {
  const iconTones = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    purple: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && (
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              iconTones[iconTone] || iconTones.blue
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
          {subtitle && <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>}
        </div>
      </div>
      {(pill || right) && (
        <div className="flex items-center gap-2 shrink-0">
          {pill && (
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold whitespace-nowrap">
              {pill}
            </span>
          )}
          {right}
        </div>
      )}
    </div>
  );
}

export function ToastBanner({ message }) {
  if (!message) return null;
  return (
    <div className="mb-5 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-2 shadow-lg">
      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        className={`bg-white rounded-3xl shadow-2xl border border-slate-200 w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#071a3d] to-[#0f3478] text-white flex items-center justify-between">
          <h3 className="font-bold text-sm">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
