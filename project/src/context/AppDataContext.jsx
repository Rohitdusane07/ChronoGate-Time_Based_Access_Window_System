import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, API_BASE, getAuthToken } from '@/api/client';
import { useAuth } from '@/context/AuthContext';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const { user, serverOffset, syncServerOffset, updateSession } = useAuth();

  const [users, setUsers] = useState([]);
  const [windows, setWindows] = useState([]);
  const [myWindows, setMyWindows] = useState([]);
  const [currentWindow, setCurrentWindow] = useState(null);
  const [logs, setLogs] = useState([]);
  const [history, setHistory] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [resources, setResources] = useState([]);
  const [userStats, setUserStats] = useState({ totalSessions: 0, failedAttempts: 0 });
  const [adminDashboard, setAdminDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshAll = useCallback(async ({ silent = false } = {}) => {
    if (!user) {
      setUsers([]);
      setWindows([]);
      setMyWindows([]);
      setCurrentWindow(null);
      setLogs([]);
      setHistory([]);
      setNotifications([]);
      setResources([]);
      setUserStats({ totalSessions: 0, failedAttempts: 0 });
      setAdminDashboard(null);
      setError('');
      return;
    }

    if (!silent) setLoading(true);
    setError('');
    try {
      const isAdmin = user.role === 'ADMIN';
      const baseRequests = [
        api.get('/api/dashboard/user'),
        api.get('/api/resources'),
        api.get(isAdmin ? '/api/logs' : '/api/logs/my'),
        api.get('/api/history'),
        api.get('/api/notifications'),
      ];

      if (isAdmin) {
        baseRequests.push(
          api.get('/api/dashboard/admin'),
          api.get('/api/users'),
          api.get('/api/access')
        );
      }

      const results = await Promise.all(baseRequests);
      const [userDash, resList, logsRes, histRes, notifRes, adminDash, usersRes, allWinRes] = results;

      syncServerOffset(userDash.serverTime);
      setCurrentWindow(userDash.currentWindow || null);
      setMyWindows(userDash.windows || []);
      setUserStats(userDash.stats || { totalSessions: 0, failedAttempts: 0 });
      setResources(resList.resources || []);
      setLogs(logsRes.logs || []);
      setHistory(histRes.history || []);
      setNotifications(notifRes.notifications || []);

      if (isAdmin) {
        setAdminDashboard(adminDash || null);
        setUsers(usersRes?.users || []);
        setWindows(allWinRes?.windows || []);
      } else {
        setWindows(userDash.windows || []);
        setUsers([]);
        setAdminDashboard(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load data from server.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user, syncServerOffset]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Real-time Server-Sent Events + window focus sync
  useEffect(() => {
    if (!user) return undefined;

    const token = getAuthToken();
    const eventsUrl = token
      ? `${API_BASE}/api/events?token=${encodeURIComponent(token)}`
      : `${API_BASE}/api/events`;
    const es = new EventSource(eventsUrl, { withCredentials: true });
    const onRealtimeUpdate = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed?.serverTime) syncServerOffset(parsed.serverTime);
      } catch {
        // ignore parse errors
      }
      refreshAll({ silent: true });
    };

    es.addEventListener('connected', (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed?.serverTime) syncServerOffset(parsed.serverTime);
      } catch {
        // ignore
      }
    });
    es.addEventListener('access:updated', onRealtimeUpdate);
    es.addEventListener('logs:updated', onRealtimeUpdate);

    const onFocus = () => refreshAll({ silent: true });
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refreshAll({ silent: true });
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    const fallbackInterval = setInterval(() => {
      refreshAll({ silent: true });
    }, 60000);

    return () => {
      es.close();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(fallbackInterval);
    };
  }, [user, refreshAll, syncServerOffset]);

  // Automatically re-sync with backend when the current window starts or expires
  useEffect(() => {
    if (!user || !currentWindow) return;
    const serverNow = Date.now() + serverOffset;
    let targetMs = null;

    if (currentWindow.status === 'UPCOMING') {
      targetMs = currentWindow.start - serverNow;
    } else if (currentWindow.status === 'ACTIVE') {
      targetMs = currentWindow.end - serverNow;
    }

    if (targetMs === null) return;
    // Cap timeout at 24h to avoid Node/browser 32-bit timer overflow
    const MAX_TIMEOUT = 24 * 60 * 60 * 1000;
    if (targetMs > MAX_TIMEOUT) return;

    const delay = Math.max(300, targetMs + 350);
    const timer = setTimeout(() => {
      refreshAll();
    }, delay);

    return () => clearTimeout(timer);
  }, [user, currentWindow, serverOffset, refreshAll]);

  const value = useMemo(() => {
    const currentWindowFor = (userId) => {
      if (user && userId === user.id && currentWindow) return currentWindow;
      const list = windows.filter((w) => w.userId === userId);
      return (
        list.find((w) => w.status === 'ACTIVE') ||
        list.find((w) => w.status === 'UPCOMING') ||
        list.find((w) => w.status === 'REVOKED') ||
        list.find((w) => w.status === 'EXPIRED') ||
        null
      );
    };

    const addUserWindow = async ({ userId, start, end, reason }) => {
      try {
        const data = await api.post('/api/access', {
          userId,
          startTime: start,
          endTime: end,
          description: reason,
        });
        syncServerOffset(data.serverTime);
        await refreshAll();
        return { ok: true, window: data.window };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    const updateWindow = async (id, patch) => {
      try {
        const data = await api.put(`/api/access/${id}`, {
          userId: patch.userId,
          startTime: patch.start ?? patch.startTime,
          endTime: patch.end ?? patch.endTime,
          description: patch.reason ?? patch.description,
        });
        syncServerOffset(data.serverTime);
        await refreshAll();
        return { ok: true, window: data.window };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    const deleteWindow = async (id) => {
      try {
        const data = await api.delete(`/api/access/${id}`);
        syncServerOffset(data.serverTime);
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    const revokeWindow = async (id, reason) => {
      try {
        const data = await api.patch(`/api/access/${id}/revoke`, { reason });
        syncServerOffset(data.serverTime);
        await refreshAll();
        return { ok: true, window: data.window };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    const attemptAccess = async (resource) => {
      try {
        const data = await api.get(`/api/resources/${resource.id}`);
        syncServerOffset(data.serverTime);
        await refreshAll();
        return {
          ok: true,
          outcome: data.outcome || 'GRANTED',
          status: data.status || 'ACTIVE',
          reason: data.reason,
          resource: data.resource,
        };
      } catch (err) {
        if (err.data?.serverTime) syncServerOffset(err.data.serverTime);
        await refreshAll();
        return {
          ok: false,
          outcome: err.data?.outcome || 'DENIED',
          status: err.data?.status || 'DENIED',
          reason: err.data?.reason || err.message || 'Access denied',
          resource,
        };
      }
    };

    const updateUser = async (id, patch) => {
      try {
        const data = await api.patch(`/api/users/${id}`, patch);
        syncServerOffset(data.serverTime);
        if (user && id === user.id) {
          updateSession(data.user);
        }
        await refreshAll();
        return { ok: true, user: data.user };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    const updateUserStatus = async (id, accountStatus) => {
      try {
        const data = await api.patch(`/api/users/${id}/status`, { accountStatus });
        syncServerOffset(data.serverTime);
        await refreshAll();
        return { ok: true, user: data.user };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    const markNotificationRead = async (id) => {
      try {
        await api.patch(`/api/notifications/${id}/read`);
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    const markAllNotificationsRead = async () => {
      try {
        await api.patch('/api/notifications/read-all');
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    };

    return {
      users,
      windows,
      myWindows,
      currentWindow,
      logs,
      history,
      notifications,
      resources,
      userStats,
      adminDashboard,
      loading,
      error,
      refreshAll,
      currentWindowFor,
      getUser: (id) => users.find((u) => u.id === id) || null,
      addUserWindow,
      updateWindow,
      deleteWindow,
      revokeWindow,
      attemptAccess,
      updateUser,
      updateUserStatus,
      markNotificationRead,
      markAllNotificationsRead,
    };
  }, [
    users,
    windows,
    myWindows,
    currentWindow,
    logs,
    history,
    notifications,
    resources,
    userStats,
    adminDashboard,
    loading,
    error,
    refreshAll,
    user,
    syncServerOffset,
    updateSession,
  ]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}
