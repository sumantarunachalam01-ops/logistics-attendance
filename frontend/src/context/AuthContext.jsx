import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('logitrack_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('logitrack_token') || null);
  const [loading, setLoading] = useState(false);

  // Silently sync fresh user profile (e.g., additive Sales Person role updates) on mount
  useEffect(() => {
    if (!token) return;
    let active = true;
    apiRequest('/auth/me', {}, 0)
      .then((res) => {
        if (!active || !res?.success || !res?.data?.user) return;
        const freshUser = res.data.user;
        setUser((prev) => {
          const merged = { ...(prev || {}), ...freshUser };
          try {
            localStorage.setItem('logitrack_user', JSON.stringify(merged));
          } catch (_) {}
          return merged;
        });
      })
      .catch(() => {
        // Ignore transient offline/cold-start errors here; active requests handle retries/401
      });
    return () => {
      active = false;
    };
  }, [token]);

  const login = async (identifier, password) => {
    setLoading(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });

      if (res.success && res.data) {
        const { token: jwtToken, user: userData } = res.data;
        setToken(jwtToken);
        setUser(userData);
        localStorage.setItem('logitrack_token', jwtToken);
        localStorage.setItem('logitrack_user', JSON.stringify(userData));
        return { success: true, user: userData };
      }
      throw new Error(res.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (token) {
        await apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
      }
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('logitrack_token');
      localStorage.removeItem('logitrack_user');
    }
  };

  const updateUser = (userData, newToken) => {
    if (userData) {
      setUser(prev => ({ ...prev, ...userData }));
      localStorage.setItem('logitrack_user', JSON.stringify({ ...user, ...userData }));
    }
    if (newToken) {
      setToken(newToken);
      localStorage.setItem('logitrack_token', newToken);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUser, loading, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
