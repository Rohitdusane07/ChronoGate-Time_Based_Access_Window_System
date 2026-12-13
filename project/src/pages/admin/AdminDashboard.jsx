import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Activity, Clock, XCircle, Ban, ShieldX,
  KeyRound, ShieldAlert, LogIn,
} from 'lucide-react';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import { AccessActivityChart, StatusDistributionChart, WeeklyActivityChart } from '@/components/charts/Charts';
import { formatDateTime } from '@/utils/helpers';
import { useNow } from '@/hooks/useNow';

const EVENT_CONF = {
  USER_LOGIN: { icon: LogIn, color: 'var(--primary)', bg: 'var(--primary-soft)' },
  USER_REGISTER: { icon: Users, color: 'var(--primary)', bg: 'var(--primary-soft)' },
  ACCESS_GRANTED: { icon: KeyRound, color: 'var(--success)', bg: 'var(--success-soft)' },
  ACCESS_DENIED: { icon: ShieldAlert, color: 'var(--danger)', bg: 'var(--danger-soft)' },
  WINDOW_CREATED: { icon: Clock, color: 'var(--secondary)', bg: 'var(--secondary-soft)' },
  WINDOW_UPDATED: { icon: Clock, color: 'var(--primary)', bg: 'var(--primary-soft)' },
  ACCESS_REVOKED: { icon: Ban, color: 'var(--danger)', bg: 'var(--danger-soft)' },
};

export default function AdminDashboard() {
  const { serverOffset } = useAuth();
  const { adminDashboard, loading, error } = useAppData();
  useNow(1000, serverOffset);

  const stats = adminDashboard?.stats || {
    totalUsers: 0,
    activeWindows: 0,
    upcomingWindows: 0,
    expiredWindows: 0,
    revokedPermissions: 0,
    grantedAttempts: 0,
    deniedAttempts: 0,
  };

  const daily = adminDashboard?.dailySeries || [];
  const distribution = useMemo(
    () =>
      adminDashboard?.distribution || [
        { name: 'Active', value: 0 },
        { name: 'Upcoming', value: 0 },
        { name: 'Expired', value: 0 },
        { name: 'Revoked', value: 0 },
      ],
    [adminDashboard]
  );
  const recentEvents = adminDashboard?.recentEvents || [];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Welcome back, Admin</h1>
          <p className="sub">Security and access management overview.</p>
        </div>
        <span className="badge badge-primary"><Activity size={12} /> Live monitoring</span>
      </div>

      {error && (
        <div className="card mb-16" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '12px 16px', fontSize: 13.5, fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div className="grid grid-6 mb-24">
        <StatCard icon={Users} label="Registered Users" value={loading && !adminDashboard ? '…' : stats.totalUsers} tone="primary" />
        <StatCard icon={Activity} label="Active Windows" value={loading && !adminDashboard ? '…' : stats.activeWindows} tone="success" />
        <StatCard icon={Clock} label="Upcoming Windows" value={loading && !adminDashboard ? '…' : stats.upcomingWindows} tone="warning" />
        <StatCard icon={XCircle} label="Expired Windows" value={loading && !adminDashboard ? '…' : stats.expiredWindows} tone="secondary" />
        <StatCard icon={Ban} label="Revoked Permissions" value={loading && !adminDashboard ? '…' : stats.revokedPermissions} tone="violet" />
        <StatCard icon={ShieldX} label="Denied Attempts" value={loading && !adminDashboard ? '…' : stats.deniedAttempts} tone="danger" />
      </div>

      <div className="grid grid-2 mb-24">
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Access Activity</div>
              <div className="card-sub">
                Granted ({stats.grantedAttempts}) vs. denied ({stats.deniedAttempts}) — last 7 days.
              </div>
            </div>
          </div>
          <AccessActivityChart data={daily} />
        </div>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Access Status Distribution</div>
              <div className="card-sub">Current state of all access windows.</div>
            </div>
          </div>
          <StatusDistributionChart data={distribution} />
        </div>
      </div>

      <div className="grid grid-half">
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Weekly Security Activity</div>
              <div className="card-sub">Sign-ins, access checks and denials per day.</div>
            </div>
          </div>
          <WeeklyActivityChart data={daily} />
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Recent Security Activity</div>
              <div className="card-sub">Latest events across the platform.</div>
            </div>
            <Link to="/logs" className="link" style={{ fontSize: 12.5 }}>View all</Link>
          </div>
          {recentEvents.length === 0 ? (
            <p className="cell-soft">No security events recorded yet.</p>
          ) : (
            <div className="timeline">
              {recentEvents.slice(0, 5).map((l) => {
                const conf = EVENT_CONF[l.action] || EVENT_CONF.ACCESS_GRANTED;
                const Icon = conf.icon;
                return (
                  <div key={l.id} className="timeline-item">
                    <div className="timeline-dot" style={{ background: conf.color }}>
                      <Icon size={9} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <b style={{ fontSize: 13.5 }}>{l.userName}</b>
                      <StatusBadge status={l.status} withIcon={false} />
                    </div>
                    <div className="cell-soft" style={{ marginTop: 2 }}>{l.action.replaceAll('_', ' ')} — {l.reason}</div>
                    <div className="timeline-time">{formatDateTime(l.date)} · IP {l.ip}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
