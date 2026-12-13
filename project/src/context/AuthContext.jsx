import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '@/api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [serverOffset, setServerOffset] = useState(0);

  const syncServerOffset = useCallback((serverTime) => {
    if (typeof serverTime === 'number') {
      setServerOffset(serverTime - Date.now());
    }
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const data = await api.get('/api/auth/me');
      setUser(data.user);
      syncServerOffset(data.serverTime);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [syncServerOffset]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const onUnauthorized = () => {
      setAuthToken(null);
      setUser(null);
    };
    window.addEventListener('chronogate:unauthorized', onUnauthorized);
    return () => window.removeEventListener('chronogate:unauthorized', onUnauthorized);
  }, []);

  const login = async (identifier, password) => {
    try {
      const data = await api.post('/api/auth/login', { identifier, password });
      setAuthToken(data.token || null);
      setUser(data.user);
      syncServerOffset(data.serverTime);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, error: err.message || 'Sign in failed.' };
    }
  };

  const register = async ({ fullName, email, password }) => {
    try {
      const data = await api.post('/api/auth/register', { fullName, email, password });
      syncServerOffset(data.serverTime);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, error: err.message || 'Registration failed.' };
    }
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // clear local auth state even if network fails
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  };

  const updateSession = (patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        serverOffset,
        syncServerOffset,
        login,
        register,
        logout,
        refreshMe,
        updateSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
