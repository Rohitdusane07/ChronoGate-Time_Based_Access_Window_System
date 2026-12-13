import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import AccessStatusHero from '@/components/dashboard/AccessStatusHero';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import WindowTimeline from '@/components/dashboard/WindowTimeline';
import ProtectedResourceModal from '@/components/modals/ProtectedResourceModal';
import { formatDateTime, formatDuration } from '@/utils/helpers';
import { Layout, FolderOpen, BarChart3, Lock, Clock, CheckCircle2, ShieldAlert, Ban } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useNow } from '@/hooks/useNow';

const ICONS = { layout: Layout, folder: FolderOpen, chart: BarChart3, lock: Lock };

export default function MyAccess() {
  const { serverOffset } = useAuth();
  const { myWindows, currentWindow, resources, attemptAccess, loading } = useAppData();
  const toast = useToast();
  const now = useNow(1000, serverOffset);
  const [attemptingId, setAttemptingId] = useState(null);
  const [lastOutcome, setLastOutcome] = useState(null);
  const [openedResource, setOpenedResource] = useState(null);

  const sortedWindows = [...myWindows].sort((a, b) => b.start - a.start);
  const current = currentWindow;

  const onAccess = async (resource) => {
    setAttemptingId(resource.id);
    const res = await attemptAccess(resource);
    setAttemptingId(null);
    setLastOutcome({ ...res, resource: resource.name });
    if (res.outcome === 'GRANTED') {
      setOpenedResource(res);
      toast(`Access granted to ${resource.name}.`, 'success');
    } else if (res.outcome === 'REVOKED') {
      toast(`Access revoked — ${resource.name}.`, 'error');
    } else {
      toast(`Access denied to ${resource.name}: ${res.reason}`, 'error');
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>My Access</h1>
          <p className="sub">Your current access window, protected resources and assigned history.</p>
        </div>
        <StatusBadge status={current?.status || 'NONE'} />
      </div>

      <AccessStatusHero window={current} />

      <div className="grid grid-half">
        <div>
          <div className="card mb-16">
            <div className="card-head">
              <div className="card-title">Protected Resources</div>
              <StatusBadge status={current?.status || 'NONE'} withIcon={false} />
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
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
              <div className="card-title">Assigned Windows</div>
            </div>
            {loading && sortedWindows.length === 0 ? (
              <div className="skeleton" style={{ height: 120 }} />
            ) : sortedWindows.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No windows assigned"
                message="When an administrator assigns you an access window it will appear here."
              />
            ) : (
              <div className="table-wrap" style={{ boxShadow: 'none' }}>
                <table className="data-table" style={{ minWidth: 520 }}>
                  <thead>
                    <tr><th>Window</th><th>Start</th><th>End</th><th>Duration</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {sortedWindows.map((w) => (
                      <tr key={w.id}>
                        <td>
                          <div className="cell-strong mono">{w.id.slice(-8)}</div>
                          <div className="cell-soft">{w.reason}</div>
                        </td>
                        <td className="cell-soft">{formatDateTime(w.start)}</td>
                        <td className="cell-soft">{formatDateTime(w.end)}</td>
                        <td>{formatDuration(w.end - w.start)}</td>
                        <td><StatusBadge status={w.status} withIcon={false} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ alignSelf: 'flex-start' }}>
          <div className="card-head">
            <div className="card-title">Access Timeline</div>
          </div>
          {sortedWindows.length === 0 ? (
            <EmptyState icon={Clock} title="Timeline empty" message="Assigned windows will show up on this timeline." />
          ) : (
            <WindowTimeline windows={sortedWindows} />
          )}
        </div>
      </div>

      <ProtectedResourceModal
        open={!!openedResource}
        onClose={() => setOpenedResource(null)}
        result={openedResource}
        currentWindow={current}
        now={now}
      />
    </div>
  );
}
