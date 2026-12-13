import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, KeyRound, Clock, Users, ScrollText, History,
  Bell, Settings, LogOut, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import { initials } from '@/utils/helpers';
import Logo from '@/components/common/Logo';

export default function Sidebar({ collapsed, mobileOpen, onCloseMobile }) {
  const { user, logout } = useAuth();
  const { notifications } = useAppData();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';
  const unread = notifications.filter((n) => n.userId === user?.id && !n.read).length;

  const mainLinks = [
    { to: '/', icon: LayoutDashboard, label: 'Overview' },
    { to: '/my-access', icon: KeyRound, label: 'My Access' },
    { to: '/access-windows', icon: Clock, label: 'Access Windows' },
    ...(isAdmin ? [{ to: '/users', icon: Users, label: 'User Management' }] : []),
    { to: '/logs', icon: ScrollText, label: 'Access Logs' },
    { to: '/history', icon: History, label: 'Access History' },
    { to: '/notifications', icon: Bell, label: 'Notifications', badge: unread },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <Logo collapsed={collapsed && window.innerWidth > 1080} />
        <nav className="sidebar-nav">
          <div className="sidebar-section-title">Main</div>
          {mainLinks.map(({ to, icon: Icon, label, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={onCloseMobile}
            >
              <Icon size={18} />
              <span className="nav-label">{label}</span>
              {badge > 0 && <span className="nav-badge">{badge}</span>}
            </NavLink>
          ))}
          <div className="sidebar-section-title">Account</div>
          <button className="nav-item" onClick={handleLogout} type="button">
            <LogOut size={18} />
            <span className="nav-label">Logout</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <span className="avatar" style={{ background: user.avatarColor || '#3B82F6' }}>
                {initials(user.fullName)}
              </span>
              <div className="sidebar-user-meta">
                <b>{user.fullName}</b>
                <span>{user.role}</span>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 8px 0', color: 'var(--text-faint)', fontSize: 11 }}>
            <ShieldCheck size={13} />
            <span>Protected by JWT &amp; MongoDB</span>
          </div>
        </div>
      </aside>
    </>
  );
}
