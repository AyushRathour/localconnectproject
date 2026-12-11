import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, setAuthToken } from '../services/api';
import { Provider, User } from '../types';

interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'customer' | 'provider';
  category?: string;
}

interface AuthContextValue {
  user: User | null;
  providerProfile: Provider | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  setupInitialAdmin: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [providerProfile, setProviderProfile] = useState<Provider | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user || null);
      setProviderProfile(data.providerProfile || null);
    } catch {
      setUser(null);
      setProviderProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.token) setAuthToken(data.token);
    setUser(data.user);
    await refreshUser();
    return data.user;
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    const { data } = await api.post('/auth/register', payload);
    if (data.token) setAuthToken(data.token);
    setUser(data.user);
    await refreshUser();
    return data.user;
  };

  const setupInitialAdmin = async (name: string, email: string, password: string): Promise<User> => {
    const { data } = await api.post('/auth/setup-admin', { name, email, password });
    if (data.token) setAuthToken(data.token);
    setUser(data.user);
    await refreshUser();
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAuthToken(null);
      setUser(null);
      setProviderProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        providerProfile,
        loading,
        login,
        register,
        setupInitialAdmin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function getDashboardPath(role?: User['role']): string {
  if (role === 'admin') return '/admin';
  if (role === 'provider') return '/provider';
  return '/customer';
}
