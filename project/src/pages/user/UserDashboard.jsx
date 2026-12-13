import { useMemo, useState } from 'react';
import {
  Activity, Timer, KeyRound, ShieldX, Layout, FolderOpen, BarChart3,
  Lock, CheckCircle2, ShieldAlert, Clock, Ban,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import { useToast } from '@/context/ToastContext';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import AccessStatusHero from '@/components/dashboard/AccessStatusHero';
import ProtectedResourceModal from '@/components/modals/ProtectedResourceModal';
import { formatDateTime, formatDuration } from '@/utils/helpers';
import { useNow } from '@/hooks/useNow';

const ICONS = { layout: Layout, folder: FolderOpen, chart: BarChart3, lock: Lock };

export default function UserDashboard() {
  const { user, serverOffset } = useAuth();
  const {
    currentWindow, myWindows, resources, attemptAccess, logs, userStats, loading, error,
  } = useAppData();
  const toast = useToast();
  const now = useNow(1000, serverOffset);
  const [lastOutcome, setLastOutcome] = useState(null);
  const [attemptingId, setAttemptingId] = useState(null);
  const [openedResource, setOpenedResource] = useState(null);

  const win = currentWindow;
  const myLogs = useMemo(() => logs.filter((l) => l.userId === user.id), [logs, user.id]);

  const stats = useMemo(() => {
    const sessions = userStats?.totalSessions ?? myLogs.filter((l) => l.status === 'GRANTED').length;
    const failed = userStats?.failedAttempts ?? myLogs.filter((l) => l.status === 'DENIED').length;
    const active = win?.status === 'ACTIVE';
    const remaining = active ? Math.max(0, win.end - now) : 0;
    return { sessions, failed, active, remaining };
  }, [userStats, myLogs, win, now]);

  const onAccess = async (resource) => {
    setAttemptingId(resource.id);
    const res = await attemptAccess(resource);
    setAttemptingId(null);
    setLastOutcome({ ...res, resource: resource.name });

    if (res.outcome === 'GRANTED') {
      setOpenedResource(res);
      toast(`Access granted to ${resource.name}.`, 'success');
    } else if (res.outcome === 'REVOKED') {
      toast(`Access revoked — ${resource.name} is no longer available.`, 'error');
    } else {
      toast(`Access denied to ${resource.name}: ${res.reason}`, 'error');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Welcome back, {user.fullName.split(' ')[0]}!</h1>
          <p className="sub">Monitor your access permissions and time windows.</p>
        </div>
        <StatusBadge status={win?.status || 'NONE'} />
      </div>

      {error && (
        <div className="card mb-16" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '12px 16px', fontSize: 13.5, fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div className="grid grid-4 mb-24">
        <StatCard icon={Activity} label="Current Access Status" value={loading && !win ? '…' : (win?.status || 'NONE')} tone={stats.active ? 'success' : 'warning'} />
        <StatCard icon={Timer} label="Remaining Access Time" value={stats.active ? formatDuration(stats.remaining) : '—'} tone="primary" />
        <StatCard icon={KeyRound} label="Total Access Sessions" value={stats.sessions} tone="secondary" />
        <StatCard icon={ShieldX} label="Failed Access Attempts" value={stats.failed} tone="danger" />
      </div>

      <AccessStatusHero window={win} />

      <div className="grid grid-half mb-24">
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Protected Resources</div>
              <div className="card-sub">Access is verified on the server against your assigned window.</div>
            </div>
            <StatusBadge status={win?.status || 'NONE'} withIcon={false} />
          </div>
          {loading && resources.length === 0 ? (
            <div className="grid grid-2">
              <div className="skeleton" style={{ height: 84 }} />
              <div className="skeleton" style={{ height: 84 }} />
            </div>
          ) : (
            <div className="grid grid-2">
              {resources.map((r) => {
                const Icon = ICONS[r.icon] || Lock;
                const busy = attemptingId === r.id;
                return (
                  <div key={r.id} className="card resource-card" style={{ boxShadow: 'none' }}>
                    <div className="resource-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                      <Icon size={20} />
                    </div>
                    <div className="resource-body">
                      <b>{r.name}</b>
                      <span>{r.description}</span>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => onAccess(r)} disabled={busy}>
                      {busy ? 'Checking…' : 'Access'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {lastOutcome && (
            <div
              className="mt-16"
              style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px',
                borderRadius: 10, fontSize: 13.5, fontWeight: 600,
                background: lastOutcome.outcome === 'GRANTED' ? 'var(--success-soft)' : lastOutcome.outcome === 'REVOKED' ? 'var(--danger-soft)' : 'var(--warning-soft)',
                color: lastOutcome.outcome === 'GRANTED' ? 'var(--success)' : lastOutcome.outcome === 'REVOKED' ? 'var(--danger)' : 'var(--warning)',
              }}
            >
              {lastOutcome.outcome === 'GRANTED' ? <CheckCircle2 size={17} /> : lastOutcome.outcome === 'REVOKED' ? <Ban size={17} /> : <ShieldAlert size={17} />}
              {lastOutcome.outcome === 'GRANTED' ? 'Access granted' : lastOutcome.outcome === 'REVOKED' ? 'Access revoked' : 'Access denied'} — {lastOutcome.resource}: {lastOutcome.reason}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Access Window Timeline</div>
          </div>
          {loading && myWindows.length === 0 ? (
            <div className="skeleton" style={{ height: 140 }} />
          ) : myWindows.length === 0 ? (
            <p style={{ color: 'var(--text-soft)', fontSize: 13 }}>No access windows assigned yet.</p>
          ) : (
            <MyTimeline windows={myWindows} />
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title">Recent Activity</div>
            <div className="card-sub">Your latest access events.</div>
          </div>
        </div>
        <div className="table-wrap" style={{ boxShadow: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Resource</th>
                <th>Action</th>
                <th>Status</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {myLogs.slice(0, 8).map((l) => (
                <tr key={l.id}>
                  <td className="cell-soft">{formatDateTime(l.date)}</td>
                  <td className="cell-strong">{l.resource}</td>
                  <td>{l.action.replaceAll('_', ' ')}</td>
                  <td><StatusBadge status={l.status} withIcon={false} /></td>
                  <td className="cell-soft">{l.reason}</td>
                </tr>
              ))}
              {myLogs.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-soft)', padding: 24 }}>No activity recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProtectedResourceModal
        open={!!openedResource}
        onClose={() => setOpenedResource(null)}
        result={openedResource}
        currentWindow={win}
        now={now}
      />
    </div>
  );
}

function MyTimeline({ windows }) {
  const icons = { UPCOMING: Clock, ACTIVE: Activity, EXPIRED: XCircleIcon, REVOKED: Ban };
  const colors = { UPCOMING: 'var(--warning)', ACTIVE: 'var(--success)', EXPIRED: 'var(--text-faint)', REVOKED: 'var(--danger)' };
  const sorted = [...windows].sort((a, b) => b.start - a.start);
  return (
    <div className="timeline">
      {sorted.map((w) => {
        const Icon = icons[w.status] || Clock;
        return (
          <div key={w.id} className="timeline-item">
            <div className="timeline-dot" style={{ background: colors[w.status] }}><Icon size={9} /></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <b style={{ fontSize: 13.5 }}>{w.reason}</b>
              <StatusBadge status={w.status} withIcon={false} />
            </div>
            <div className="timeline-time">{formatDateTime(w.start)} → {formatDateTime(w.end)} · {formatDuration(w.end - w.start)}</div>
          </div>
        );
      })}
    </div>
  );
}

function XCircleIcon() {
  return <ShieldX size={9} />;
}
