import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import AddLeadPage from './pages/AddLeadPage';
import BotBuilderPage from './pages/BotBuilderPage';
import CommissionsPage from './pages/CommissionsPage';
import DashboardPage from './pages/DashboardPage';
import LeadsPage from './pages/LeadsPage';
import LoginPage from './pages/LoginPage';
import PartnersPage from './pages/PartnersPage';
import ReportsPage from './pages/ReportsPage';
import RoleDashboardPage from './pages/RoleDashboardPage';
import SettingsPage from './pages/SettingsPage';
import UsersPage from './pages/UsersPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f6fb] text-sm font-semibold text-slate-500">
        Loading Gatekeeper CRM...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/leads"
              element={
                <ProtectedRoute>
                  <LeadsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/add-lead"
              element={
                <ProtectedRoute>
                  <AddLeadPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/partners"
              element={
                <ProtectedRoute>
                  <PartnersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/commissions"
              element={
                <ProtectedRoute>
                  <CommissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bot-builder"
              element={
                <ProtectedRoute>
                  <BotBuilderPage />
                </ProtectedRoute>
              }
            />

            {/* 7 Specialized BRD Role Dashboards */}
            <Route
              path="/operations"
              element={
                <ProtectedRoute>
                  <RoleDashboardPage roleKey="operations" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/marketing-manager"
              element={
                <ProtectedRoute>
                  <RoleDashboardPage roleKey="marketing-manager" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/marketing-executive"
              element={
                <ProtectedRoute>
                  <RoleDashboardPage roleKey="marketing-executive" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/telecaller"
              element={
                <ProtectedRoute>
                  <RoleDashboardPage roleKey="telecaller" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/property"
              element={
                <ProtectedRoute>
                  <RoleDashboardPage roleKey="property" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/loan"
              element={
                <ProtectedRoute>
                  <RoleDashboardPage roleKey="loan" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/accounts"
              element={
                <ProtectedRoute>
                  <RoleDashboardPage roleKey="accounts" />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
