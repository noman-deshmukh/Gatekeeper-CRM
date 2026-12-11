import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Globe, Lock, Mail, Shield, TrendingUp, Users, Handshake, ArrowRight } from 'lucide-react';
import { useAuth, ROLE_TO_ROUTE } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'noman@gatekeeper.crm' },
  { label: 'Operations Manager', email: 'ayesha@gatekeeper.crm' },
  { label: 'Marketing Manager', email: 'rohit@gatekeeper.crm' },
  { label: 'Marketing Executive', email: 'vikram@gatekeeper.crm' },
  { label: 'Telecaller', email: 'priya@gatekeeper.crm' },
  { label: 'Property Executive', email: 'imran@gatekeeper.crm' },
  { label: 'Loan Executive', email: 'kabir@gatekeeper.crm' },
  { label: 'Accounts Team', email: 'sara@gatekeeper.crm' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState(
    () => localStorage.getItem('gatekeeper_remembered_email') || 'noman@gatekeeper.crm',
  );
  const [password, setPassword] = useState('gatekeeper123');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);
    if (!email.trim() || !password) {
      setStatus({ type: 'error', text: 'Please enter both email and password.' });
      return;
    }

    if (rememberMe) {
      localStorage.setItem('gatekeeper_remembered_email', email.trim());
    } else {
      localStorage.removeItem('gatekeeper_remembered_email');
    }

    setSubmitting(true);
    try {
      const res = await login(email.trim(), password);
      const targetRoute = ROLE_TO_ROUTE[res.user.role] || '/dashboard';
      setStatus({ type: 'success', text: `Signed in as ${res.user.name}. Redirecting...` });
      setTimeout(() => navigate(targetRoute), 250);
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.message || 'Login failed. Please check your credentials or try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f4f7fc] overflow-x-hidden">
      {/* Left Hero Panel */}
      <div className="lg:w-[46%] bg-gradient-to-br from-[#061533] via-[#0c275e] to-[#0a3688] text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0b63f3] to-[#2e8eff] flex items-center justify-center font-extrabold text-2xl shadow-lg shadow-blue-500/40">
              G
            </div>
            <div>
              <div className="font-bold text-lg tracking-tight">Gatekeeper</div>
              <div className="text-xs text-blue-200/80">Network CRM</div>
            </div>
          </div>

          <h1 className="text-3xl lg:text-4xl font-extrabold leading-tight mb-4">
            Build Stronger <span className="text-sky-400">Connections</span>
            <br />
            Grow Your Network
          </h1>
          <p className="text-blue-100/80 text-sm lg:text-base max-w-md mb-8">
            Manage Leads, Partners and Commissions with ease — all in one powerful CRM.
          </p>

          <div className="space-y-3.5 text-sm">
            {[
              { icon: Users, label: 'Track Leads & Partners Across Societies' },
              { icon: TrendingUp, label: 'Monitor Team Performance & Conversion' },
              { icon: Handshake, label: 'Automated Commission Slabs & Wallet Payouts' },
              { icon: Shield, label: '15-Role RBAC Security & Audit Trail' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-sky-300" />
                  </div>
                  <span className="text-blue-50 font-medium">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 text-xs text-blue-200/65">
          Gatekeeper Network CRM • 11 Regional Languages • Role-Based Access
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex flex-col justify-between p-6 lg:p-10">
        <div className="flex justify-end">
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
            <Globe className="w-4 h-4 text-blue-600" />
            <select
              aria-label="Select Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-transparent outline-none"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="max-w-md w-full mx-auto bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-7 lg:p-9 my-6">
          <div className="text-center mb-6">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-[#0b63f3] to-[#2684ff] text-white font-extrabold text-2xl flex items-center justify-center shadow-md shadow-blue-500/30 mb-3">
              G
            </div>
            <div className="font-bold text-slate-900">Gatekeeper Network CRM</div>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-3">{t('welcomeBack')}</h2>
            <p className="text-xs text-slate-500 mt-1">{t('signInSub')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Quick Role Selector for seeded backend accounts */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Quick Role Account (Demo)
              </label>
              <select
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
              >
                {DEMO_ACCOUNTS.map((acc) => (
                  <option key={acc.email} value={acc.email}>
                    {acc.label} ({acc.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                {t('rememberMe')}
              </label>
              <button
                type="button"
                onClick={() =>
                  setStatus({
                    type: 'info',
                    text: 'Default seeded password for all demo accounts is: gatekeeper123',
                  })
                }
                className="font-semibold text-blue-600 hover:underline"
              >
                {t('forgotPassword')}
              </button>
            </div>

            {status && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  status.type === 'error'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : status.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                }`}
              >
                {status.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] hover:from-[#0954d1] hover:to-[#0b63f3] text-white font-bold text-sm shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <span>{submitting ? 'Signing in...' : t('loginBtn')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <div className="text-center text-xs text-slate-400">
          © 2026 Gatekeeper Network. All rights reserved.
        </div>
      </div>
    </div>
  );
}
