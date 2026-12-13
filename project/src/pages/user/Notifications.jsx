import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import { useToast } from '@/context/ToastContext';
import EmptyState from '@/components/common/EmptyState';
import { formatDateTime } from '@/utils/helpers';
import { Bell, CheckCheck, Clock, Activity, Ban, CalendarClock, XCircle } from 'lucide-react';

const TYPE_CONF = {
  GRANTED: { icon: Activity, color: 'var(--success)', bg: 'var(--success-soft)' },
  EXPIRING: { icon: Clock, color: 'var(--warning)', bg: 'var(--warning-soft)' },
  EXPIRED: { icon: XCircle, color: 'var(--text-faint)', bg: 'var(--primary-soft)' },
  REVOKED: { icon: Ban, color: 'var(--danger)', bg: 'var(--danger-soft)' },
  ASSIGNED: { icon: CalendarClock, color: 'var(--primary)', bg: 'var(--primary-soft)' },
};

export default function Notifications() {
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead, loading } = useAppData();
  const toast = useToast();
  const [filter, setFilter] = useState('ALL');

  const mine = notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => b.date - a.date);
  const filtered = filter === 'ALL' ? mine : filter === 'UNREAD' ? mine.filter((n) => !n.read) : mine.filter((n) => n.type === filter);
  const unread = mine.filter((n) => !n.read).length;

  const markAll = async () => {
    if (unread === 0) return;
    const res = await markAllNotificationsRead();
    if (res.ok) toast('All notifications marked as read.', 'success');
    else toast(res.error || 'Failed to update notifications.', 'error');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Notifications</h1>
          <p className="sub">{unread > 0 ? `You have ${unread} unread notification${unread > 1 ? 's' : ''}.` : 'You are all caught up.'}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="segment">
            {['ALL', 'UNREAD', 'ASSIGNED', 'GRANTED', 'EXPIRING', 'REVOKED'].map((f) => (
              <button key={f} className={`segment-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
          <button className="btn btn-outline" onClick={markAll} disabled={unread === 0}>
            <CheckCheck size={15} /> Mark all read
          </button>
        </div>
      </div>

      {loading && filtered.length === 0 ? (
        <div className="card"><div className="skeleton" style={{ height: 120 }} /></div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title="No notifications"
            message="Access grants, expirations and revocations will appear here as they happen."
          />
        </div>
      ) : (
        <div className="grid" style={{ gap: 12 }}>
          {filtered.map((n) => {
            const conf = TYPE_CONF[n.type] || TYPE_CONF.GRANTED;
            const Icon = conf.icon;
            return (
              <div
                key={n.id}
                className="card card-hover"
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 14,
                  borderLeft: n.read ? '1px solid var(--border)' : '3px solid var(--primary)',
                  cursor: 'default',
                }}
                onClick={() => !n.read && markNotificationRead(n.id)}
              >
                <div className="resource-icon" style={{ background: conf.bg, color: conf.color }}>
                  <Icon size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 14 }}>{n.title}</b>
                    {!n.read && <span className="badge badge-primary">NEW</span>}
                  </div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-soft)', marginTop: 3 }}>{n.message}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                    <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>{formatDateTime(n.date)}</span>
                    {!n.read && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => { e.stopPropagation(); markNotificationRead(n.id); }}
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
