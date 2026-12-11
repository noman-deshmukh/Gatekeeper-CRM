import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, clearSession, getStoredUser, getToken, setSession } from '../lib/api';

const AuthContext = createContext(null);

export const ROLE_TO_ROUTE = {
  SUPER_ADMIN: '/dashboard',
  OPERATIONS_MANAGER: '/operations',
  MARKETING_MANAGER: '/marketing-manager',
  MARKETING_EXECUTIVE: '/marketing-executive',
  TELECALLER_MANAGER: '/telecaller',
  TELECALLER: '/telecaller',
  PROPERTY_MANAGER: '/property',
  PROPERTY_EXECUTIVE: '/property',
  LOAN_MANAGER: '/loan',
  LOAN_EXECUTIVE: '/loan',
  ACCOUNTS: '/accounts',
};

export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  OPERATIONS_MANAGER: 'Operations Manager',
  MARKETING_MANAGER: 'Marketing Manager',
  MARKETING_EXECUTIVE: 'Marketing Executive',
  TELECALLER: 'Telecaller',
  PROPERTY_EXECUTIVE: 'Property Executive',
  LOAN_EXECUTIVE: 'Loan Executive',
  ACCOUNTS: 'Accounts Team',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((profile) => {
        setUser(profile);
        setSession(token, profile);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    setSession(res.accessToken, res.user);
    setUser(res.user);
    return res;
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
