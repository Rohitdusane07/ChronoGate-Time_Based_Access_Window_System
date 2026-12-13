import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, Search, Bell, Sun, Moon, ChevronRight, ChevronDown,
  User, Settings, LogOut, FileDown,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useAppData } from '@/context/AppDataContext';
import { initials, formatDateTime } from '@/utils/helpers';

const TITLES = {
  '/': 'Overview',
  '/my-access': 'My Access',
  '/access-windows': 'Access Windows',
  '/users': 'User Management',
  '/logs': 'Access Logs',
  '/history': 'Access History',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

export default function Topbar({ onToggleSidebar, onOpenMobile }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { notifications } = useAppData();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState('');
  const userRef = useRef(null);
  const notifRef = useRef(null);

  const unread = notifications.filter((n) => n.userId === user?.id && !n.read);
  const myRecent = notifications
    .filter((n) => n.userId === user?.id)
    .slice(0, 5);

  useEffect(() => {
    const close = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const crumbs = location.pathname === '/' ? ['Dashboard'] : location.pathname.slice(1).split('/').map((s) => TITLES['/' + s] || s);

  const onSearch = (e) => {
    if (e.key === 'Enter' && query.trim()) {
      navigate(user?.role === 'ADMIN' ? `/logs?q=${encodeURIComponent(query.trim())}` : '/my-access');
      setQuery('');
    }
  };

  return (
    <header className="topbar">
      <button className="icon-btn" onClick={() => { onToggleSidebar(); onOpenMobile(); }} aria-label="Toggle sidebar">
        <Menu size={18} />
      </button>

      <div className="breadcrumbs">
        <span>ChronoGate</span>
        <ChevronRight size={13} />
        <b>{TITLES[location.pathname] || crumbs.join(' / ')}</b>
      </div>

      <div className="topbar-search search-box">
        <Search size={15} />
        <input
          className="input"
          placeholder="Search resources, logs, users…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onSearch}
        />
      </div>

      <div className="topbar-right">
        <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme" title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div ref={notifRef} style={{ position: 'relative' }}>
          <button className="icon-btn" onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications">
            <Bell size={17} />
            {unread.length > 0 && <span className="count-badge">{unread.length}</span>}
          </button>
          {notifOpen && (
            <div className="dropdown" style={{ width: 320 }}>
              <div className="dropdown-head">
                <b>Notifications</b>
                <span>{unread.length} unread</span>
              </div>
              {myRecent.length === 0 && (
                <div style={{ padding: 18, fontSize: 13, color: 'var(--text-soft)' }}>No notifications yet.</div>
              )}
              {myRecent.map((n) => (
                <button
                  key={n.id}
                  className="dropdown-item"
                  style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 2 }}
                  onClick={() => { setNotifOpen(false); navigate('/notifications'); }}
                >
                  <b style={{ fontSize: 12.5, fontWeight: 600 }}>{n.title}</b>
                  <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>{n.message}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>{formatDateTime(n.date)}</span>
                </button>
              ))}
              <div className="dropdown-sep" />
              <Link to="/notifications" className="dropdown-item" onClick={() => setNotifOpen(false)}>
                <FileDown size={15} /> View all notifications
              </Link>
            </div>
          )}
        </div>

        <div ref={userRef} style={{ position: 'relative' }}>
          <button className="topbar-user" onClick={() => setMenuOpen((o) => !o)}>
            <span className="avatar" style={{ background: user?.avatarColor || '#3B82F6' }}>{initials(user?.fullName)}</span>
            <span className="topbar-user-meta">
              <b>{user?.fullName}</b>
              <span>{user?.role}</span>
            </span>
            <ChevronDown size={14} />
          </button>
          {menuOpen && (
            <div className="dropdown">
              <div className="dropdown-head">
                <b>{user?.fullName}</b>
                <span>{user?.email}</span>
              </div>
              <div className="dropdown-sep" />
              <button className="dropdown-item" onClick={() => { setMenuOpen(false); navigate('/settings'); }}>
                <User size={15} /> Profile
              </button>
              <button className="dropdown-item" onClick={() => { setMenuOpen(false); navigate('/settings'); }}>
                <Settings size={15} /> Settings
              </button>
              <div className="dropdown-sep" />
              <button className="dropdown-item danger" onClick={async () => { await logout(); navigate('/login'); }}>
                <LogOut size={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
