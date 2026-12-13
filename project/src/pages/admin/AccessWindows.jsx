import { useMemo, useState } from 'react';
import {
  Plus, CalendarClock, TableProperties, CalendarDays, Trash2, Ban,
  Eye, Edit3, Activity, Clock, XCircle,
} from 'lucide-react';
import { useAppData } from '@/context/AppDataContext';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import WindowFormModal from '@/components/modals/WindowFormModal';
import WindowDetailsModal from '@/components/modals/WindowDetailsModal';
import { formatDateTime, formatDuration } from '@/utils/helpers';

export default function AccessWindows() {
  const { windows, deleteWindow, revokeWindow, loading, error } = useAppData();
  const { user } = useAuth();
  const toast = useToast();

  const [view, setView] = useState('table');
  const [formOpen, setFormOpen] = useState(false);
  const [editWin, setEditWin] = useState(null);
  const [detailsWin, setDetailsWin] = useState(null);
  const [deleteFor, setDeleteFor] = useState(null);
  const [revokeFor, setRevokeFor] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const isAdmin = user.role === 'ADMIN';
  const scoped = useMemo(
    () => windows.filter((w) => (isAdmin ? true : w.userId === user.id)),
    [windows, isAdmin, user.id]
  );
  const filtered = useMemo(
    () => scoped.filter((w) => statusFilter === 'ALL' || w.status === statusFilter).sort((a, b) => b.start - a.start),
    [scoped, statusFilter]
  );

  const stats = {
    active: scoped.filter((w) => w.status === 'ACTIVE').length,
    upcoming: scoped.filter((w) => w.status === 'UPCOMING').length,
    expired: scoped.filter((w) => w.status === 'EXPIRED').length,
    revoked: scoped.filter((w) => w.status === 'REVOKED').length,
  };

  const openCreate = () => {
    if (!isAdmin) return;
    setEditWin(null);
    setFormOpen(true);
  };

  const openEdit = (w) => {
    if (!isAdmin) return;
    setEditWin(w);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    const res = await deleteWindow(deleteFor.id);
    if (!res.ok) {
      toast(res.error || 'Failed to delete window.', 'error');
    } else {
      toast('Access window deleted.', 'success');
    }
    setDeleteFor(null);
  };

  const confirmRevoke = async () => {
    const res = await revokeWindow(revokeFor.id);
    if (!res.ok) {
      toast(res.error || 'Failed to revoke window.', 'error');
    } else {
      toast(`Access window revoked for ${revokeFor.userName}.`, 'success');
    }
    setRevokeFor(null);
  };

  const dayCols = useMemo(() => {
    const cols = [];
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    for (let i = 0; i < 7; i++) {
      const ds = start.getTime() + i * 86400000;
      cols.push({
        label: new Date(ds).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
        wins: filtered.filter((w) => w.start < ds + 86400000 && w.end > ds),
      });
    }
    return cols;
  }, [filtered]);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Access Windows</h1>
          <p className="sub">{isAdmin ? 'Create, edit and monitor time-based access windows.' : 'Your assigned time-based access windows.'}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="segment">
            {['ALL', 'ACTIVE', 'UPCOMING', 'EXPIRED', 'REVOKED'].map((s) => (
              <button key={s} className={`segment-btn ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>{s}</button>
            ))}
          </div>
          <div className="segment">
            <button className={`segment-btn ${view === 'table' ? 'active' : ''}`} onClick={() => setView('table')}><TableProperties size={14} /> Table</button>
            <button className={`segment-btn ${view === 'calendar' ? 'active' : ''}`} onClick={() => setView('calendar')}><CalendarDays size={14} /> Timeline</button>
          </div>
          {isAdmin && (
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={15} /> Create access window
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="card mb-16" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '12px 16px', fontSize: 13.5, fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div className="grid grid-4 mb-24">
        <StatCard icon={Activity} label="Active" value={stats.active} tone="success" />
        <StatCard icon={Clock} label="Upcoming" value={stats.upcoming} tone="warning" />
        <StatCard icon={XCircle} label="Expired" value={stats.expired} tone="secondary" />
        <StatCard icon={Ban} label="Revoked" value={stats.revoked} tone="danger" />
      </div>

      {loading && scoped.length === 0 ? (
        <div className="card"><div className="skeleton" style={{ height: 180 }} /></div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={CalendarClock}
            title="No access windows"
            message={isAdmin ? 'No access windows match this view. Create one to get started.' : 'No access windows match this filter.'}
            action={isAdmin ? <button className="btn btn-primary" onClick={openCreate}><Plus size={15} /> Create access window</button> : null}
          />
        </div>
      ) : view === 'table' ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Window</th>
                {isAdmin && <th>User</th>}
                <th>Start</th>
                <th>End</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((w) => (
                <tr key={w.id}>
                  <td className="mono cell-soft">{w.id.slice(-8)}</td>
                  {isAdmin && (
                    <td>
                      <div className="cell-strong">{w.userName}</div>
                      <div className="cell-soft">{w.userEmail}</div>
                    </td>
                  )}
                  <td className="cell-soft">{formatDateTime(w.start)}</td>
                  <td className="cell-soft">{formatDateTime(w.end)}</td>
                  <td>{formatDuration(w.end - w.start)}</td>
                  <td><StatusBadge status={w.status} withIcon={false} /></td>
                  <td className="cell-soft" style={{ maxWidth: 220 }}>{w.reason}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-ghost btn-sm" title="Details" onClick={() => setDetailsWin(w)}><Eye size={14} /></button>
                      {isAdmin && (
                        <>
                          <button className="btn btn-ghost btn-sm" title="Edit" onClick={() => openEdit(w)}><Edit3 size={14} /></button>
                          {w.status !== 'REVOKED' && (
                            <button className="btn btn-ghost btn-sm" title="Revoke" style={{ color: 'var(--warning)' }} onClick={() => setRevokeFor(w)}><Ban size={14} /></button>
                          )}
                          <button className="btn btn-ghost btn-sm" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => setDeleteFor(w)}><Trash2 size={14} /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card" style={{ overflowX: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(140px, 1fr))', gap: 10, minWidth: 980 }}>
            {dayCols.map((col) => (
              <div key={col.label}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-soft)', textAlign: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', marginBottom: 10 }}>
                  {col.label}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {col.wins.length === 0 && <div style={{ fontSize: 11.5, color: 'var(--text-faint)', textAlign: 'center', padding: '10px 4px' }}>—</div>}
                  {col.wins.map((w) => (
                    <button
                      key={w.id}
                      className="card"
                      style={{
                        padding: '10px 12px', cursor: 'pointer', textAlign: 'left',
                        borderLeft: `3px solid ${w.status === 'ACTIVE' ? 'var(--success)' : w.status === 'UPCOMING' ? 'var(--warning)' : w.status === 'REVOKED' ? 'var(--danger)' : 'var(--text-faint)'}`,
                      }}
                      onClick={() => setDetailsWin(w)}
                    >
                      <b style={{ fontSize: 12.5, display: 'block' }}>{isAdmin ? w.userName : w.reason}</b>
                      <span className="cell-soft" style={{ fontSize: 11 }}>{new Date(w.start).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} → {new Date(w.end).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                      <div style={{ marginTop: 6 }}><StatusBadge status={w.status} withIcon={false} /></div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {formOpen && (
        <WindowFormModal
          open
          window={editWin}
          onClose={() => { setFormOpen(false); setEditWin(null); }}
        />
      )}
      <WindowDetailsModal open={!!detailsWin} onClose={() => setDetailsWin(null)} window={detailsWin} />

      <ConfirmDialog
        open={!!deleteFor}
        title="Delete access window?"
        message={deleteFor ? `Window ${deleteFor.id.slice(-8)} for ${deleteFor.userName} will be permanently removed from MongoDB.` : ''}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteFor(null)}
      />
      <ConfirmDialog
        open={!!revokeFor}
        title="Revoke access now?"
        message={revokeFor ? `${revokeFor.userName} will lose this access immediately, even before its scheduled end.` : ''}
        confirmLabel="Revoke"
        onConfirm={confirmRevoke}
        onCancel={() => setRevokeFor(null)}
      />
    </div>
  );
}
