import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  ChevronDown,
  Globe,
  HandCoins,
  Handshake,
  LayoutDashboard,
  Landmark,
  LogOut,
  Menu,
  PhoneCall,
  Rocket,
  Search,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth, ROLE_LABELS, ROLE_TO_ROUTE } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../lib/api';

const ADMIN_NAV = [
  { to: '/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/leads', labelKey: 'leads', icon: Users, badge: true },
  { to: '/partners', labelKey: 'partners', icon: Handshake },
  { to: '/commissions', labelKey: 'commissions', icon: HandCoins },
  { to: '/reports', labelKey: 'reports', icon: BarChart3 },
  { to: '/users', labelKey: 'users', icon: ShieldCheck },
  { to: '/bot-builder', labelKey: 'botBuilder', icon: Bot },
  { to: '/settings', labelKey: 'settings', icon: Settings },
];

const ROLE_WORKSPACES = [
  { key: 'SUPER_ADMIN', to: '/dashboard', label: 'Super Admin', icon: LayoutDashboard },
  { key: 'OPERATIONS_MANAGER', to: '/operations', label: 'Operations Manager', icon: Briefcase },
  { key: 'MARKETING_MANAGER', to: '/marketing-manager', label: 'Marketing Manager', icon: Building2 },
  { key: 'MARKETING_EXECUTIVE', to: '/marketing-executive', label: 'Marketing Executive', icon: UserPlus },
  { key: 'TELECALLER', to: '/telecaller', label: 'Telecaller', icon: PhoneCall },
  { key: 'PROPERTY_EXECUTIVE', to: '/property', label: 'Property Executive', icon: Building2 },
  { key: 'LOAN_EXECUTIVE', to: '/loan', label: 'Loan Executive', icon: Landmark },
  { key: 'ACCOUNTS', to: '/accounts', label: 'Accounts', icon: Wallet },
];

export default function Layout({ children, title, subtitle, searchValue, onSearchChange, headerActions }) {
  const { user, logout } = useAuth();
  const { language, setLanguage, languages, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [leadsCount, setLeadsCount] = useState(0);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    api
      .get('/notifications')
      .then((data) => Array.isArray(data) && setNotifications(data))
      .catch(() => { });
    api
      .get('/reports/dashboard')
      .then((res) => setLeadsCount(res?.kpis?.totalLeads || 0))
      .catch(() => { });
  }, [location.pathname]);

  async function handleMarkRead() {
    try {
      await api.patch('/notifications/read-all', {});
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch { }
    setNotifOpen(false);
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const initials = (user?.name || 'ND')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="h-[100dvh] overflow-hidden flex bg-[#f3f6fb]">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static top-0 left-0 z-40 h-screen lg:h-full w-64 shrink-0 bg-gradient-to-b from-[#071a3d] via-[#0c234d] to-[#081b3d] text-white flex flex-col justify-between overscroll-contain transition-transform duration-200 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
      >
        <div className="p-4 overflow-y-auto overscroll-contain flex-1">
          <div className="flex items-center justify-between px-2 py-2 mb-5">
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0b63f3] to-[#2684ff] flex items-center justify-center font-extrabold text-lg shadow-lg shadow-blue-600/30">
                G
              </div>
              <div>
                <div className="font-bold text-sm leading-tight">Gatekeeper</div>
                <div className="text-[11px] text-blue-200/75">Network CRM</div>
              </div>
            </div>
            <button
              className="lg:hidden text-white/70 hover:text-white"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${isActive
                      ? 'bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] text-white shadow-md shadow-blue-600/25'
                      : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{t(item.labelKey)}</span>
                  </span>
                  {item.badge && leadsCount > 0 && (
                    <span className="text-[11px] font-bold bg-rose-500 text-white px-2 py-0.5 rounded-full">
                      {leadsCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/50 px-3 mt-5 mb-2">
            Role Dashboards
          </div>
          <nav className="space-y-1">
            {ROLE_WORKSPACES.filter((r) => r.to !== '/dashboard').map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.key}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${isActive
                      ? 'bg-gradient-to-r from-[#0b63f3] to-[#1a75ff] text-white shadow-md'
                      : 'text-blue-100/75 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-blue-100/85 hover:bg-white/10 hover:text-white transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>

          <div className="rounded-2xl bg-gradient-to-br from-[#0e326e] to-[#09204a] border border-white/10 p-3 text-center">
            <Rocket className="w-5 h-5 text-sky-400 mx-auto mb-1" />
            <div className="text-xs font-bold">Grow Your Network</div>
            <div className="text-[10px] text-blue-200/75">Together We Achieve More</div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div
        id="mainScrollContainer"
        className="flex-1 min-w-0 h-full overflow-y-auto overscroll-contain flex flex-col"
      >
        {/* Topbar */}
        <header className="sticky top-0 z-20 w-full bg-white/95 backdrop-blur border-b border-slate-200/80 px-3 sm:px-4 lg:px-7 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchValue ?? ''}
                onChange={(e) =>
                  onSearchChange ? onSearchChange(e.target.value) : navigate('/leads')
                }
                placeholder={t('searchPlaceholder')}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100/80 border border-transparent focus:border-blue-500 focus:bg-white text-sm outline-none transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Role View Switcher */}
            <select
              aria-label="Switch Role Dashboard"
              value={
                ROLE_WORKSPACES.find((r) => r.to === location.pathname)?.to ||
                ROLE_TO_ROUTE[user?.role] ||
                '/dashboard'
              }
              onChange={(e) => navigate(e.target.value)}
              className="hidden md:block text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-2 outline-none focus:border-blue-500"
            >
              {ROLE_WORKSPACES.map((r) => (
                <option key={r.key} value={r.to}>
                  Role: {r.label}
                </option>
              ))}
            </select>

            {/* 11-Language Switcher */}
            <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-100 border border-slate-200 rounded-xl px-2 sm:px-2.5 py-1.5">
              <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <select
                aria-label="Select language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent text-[11px] sm:text-xs font-semibold text-slate-700 outline-none max-w-[82px] sm:max-w-[130px] truncate"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-600"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed left-3 right-3 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800">Notifications</span>
                    <button
                      onClick={handleMarkRead}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <div className="text-xs text-slate-400 py-4 text-center">
                        No notifications yet
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl text-xs ${n.isRead ? 'bg-slate-50 text-slate-500' : 'bg-blue-50/70 text-slate-800'
                            }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="mt-0.5 text-[11px]">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl hover:bg-slate-100"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-800 leading-tight">
                    {user?.name || 'CRM User'}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {ROLE_LABELS[user?.role] || user?.role || 'Admin'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="fixed right-3 top-14 sm:absolute sm:top-auto sm:right-0 sm:mt-2 w-48 max-w-[calc(100vw-24px)] bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 text-xs">
                  <button
                    onClick={() => navigate('/settings')}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 font-medium text-slate-700"
                  >
                    Account Settings
                  </button>
                  <button
                    onClick={() => navigate('/reports')}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 font-medium text-slate-700"
                  >
                    Reports & Export
                  </button>
                  <hr className="my-1 border-slate-100" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-50 font-semibold text-rose-600"
                  >
                    {t('logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-3 sm:p-4 lg:p-7 pb-10 min-w-0 max-w-full [overflow-x:clip]">
          {(title || headerActions) && (
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#111f38] flex items-center gap-2 sm:gap-2.5 break-words">
                  <span className="w-1 h-5 sm:h-6 rounded-full bg-blue-600 inline-block shrink-0" />
                  <span className="min-w-0 break-words">{title}</span>
                </h1>
                {subtitle && (
                  <p className="text-xs lg:text-sm text-slate-500 mt-1 break-words">{subtitle}</p>
                )}
              </div>
              {headerActions && (
                <div className="flex flex-wrap items-center gap-2 max-w-full">{headerActions}</div>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
