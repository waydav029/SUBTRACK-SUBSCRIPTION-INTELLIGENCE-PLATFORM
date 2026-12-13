import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '@/services/api';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    workspaceName?: string;
    defaultCurrency?: string;
  }) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function applyTheme(preference?: string) {
  const root = document.documentElement;
  if (preference === 'dark') {
    root.classList.add('dark');
  } else if (preference === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.toggle('dark', prefersDark);
  } else {
    root.classList.remove('dark');
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const setUser = useCallback((nextUser: User | null) => {
    setUserState(nextUser);
    applyTheme(nextUser?.themePreference);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('subtrack_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      localStorage.removeItem('subtrack_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { token, user: loggedInUser } = await authApi.login({ email, password });
      localStorage.setItem('subtrack_token', token);
      setUser(loggedInUser);
    },
    [setUser]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      workspaceName?: string;
      defaultCurrency?: string;
    }) => {
      const { token, user: registeredUser } = await authApi.register(payload);
      localStorage.setItem('subtrack_token', token);
      setUser(registeredUser);
    },
    [setUser]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('subtrack_token');
    setUser(null);
  }, [setUser]);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, setUser, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
