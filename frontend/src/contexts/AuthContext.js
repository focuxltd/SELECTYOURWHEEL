import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { authAPI, formatApiErrorDetail } from '@/lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const authAPIRef = useRef(authAPI);

  const checkAuth = useCallback(async () => {
    try {
      const { data } = await authAPIRef.current.me();
      setUser(data);
    } catch {
      setUser(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { checkAuth(); }, [checkAuth]);

  const login = useCallback(async (email, password) => {
    const { data } = await authAPIRef.current.login({ email, password });
    setUser(data);
    return data;
  }, []);

  const register = useCallback(async (formData) => {
    const { data } = await authAPIRef.current.register(formData);
    setUser(data);
    return data;
  }, []);

  const logout = useCallback(async () => {
    await authAPIRef.current.logout();
    setUser(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { formatApiErrorDetail };
