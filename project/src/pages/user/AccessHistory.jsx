import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import { formatDateTime, formatDuration } from '@/utils/helpers';
import { History as HistoryIcon, ChevronDown, KeyRound, Ban, Activity, FileClock } from 'lucide-react';

export default function AccessHistory() {
  const { user } = useAuth();
  const { windows, logs, history, loading } = useAppData();
  const [expanded, setExpanded] = useState(null);
  const [filter, setFilter] = useState('ALL');

  const isAdmin = user.role === 'ADMIN';
  const myWindows = windows.filter((w) => (isAdmin ? true : w.userId === user.id));
  const myLogs = logs.filter((l) => (isAdmin ? true : l.userId === user.id));
  const filtered = filter === 'ALL' ? myWindows : myWindows.filter((w) => w.status === filter);
  const sorted = [...filtered].sort((a, b) => b.start - a.start);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Access History</h1>
          <p className="sub">Previously assigned windows, policy modifications, and access attempts.</p>
        </div>
        <div className="segment">
          {['ALL', 'ACTIVE', 'UPCOMING', 'EXPIRED', 'REVOKED'].map((s) => (
            <button key={s} className={`segment-btn ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading && sorted.length === 0 && history.length === 0 ? (
        <div className="card"><div className="skeleton" style={{ height: 140 }} /></div>
      ) : sorted.length === 0 ? (
        <div className="card">
          <EmptyState icon={HistoryIcon} title="No history found" message="No access windows match this filter yet." />
        </div>
      ) : (
        <div className="grid mb-24" style={{ gap: 12 }}>
          {sorted.map((w) => {
            const open = expanded === w.id;
            const attempts = myLogs.filter((l) => l.userId === w.userId);
            const winChanges = history.filter((h) => h.accessWindowId === w.id);
            return (
              <div key={w.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <button
                  onClick={() => setExpanded(open ? null : w.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '16px 20px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--text)' }}
                >
                  <div className="resource-icon" style={{
                    background: w.status === 'ACTIVE' ? 'var(--success-soft)' : w.status === 'REVOKED' ? 'var(--danger-soft)' : w.status === 'UPCOMING' ? 'var(--warning-soft)' : 'var(--primary-soft)',
                    color: w.status === 'ACTIVE' ? 'var(--success)' : w.status === 'REVOKED' ? 'var(--danger)' : w.status === 'UPCOMING' ? 'var(--warning)' : 'var(--primary)',
                  }}>
                    {w.status === 'REVOKED' ? <Ban size={19} /> : w.status === 'ACTIVE' ? <Activity size={19} /> : <KeyRound size={19} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <b style={{ fontSize: 14 }}>{isAdmin ? w.userName : w.reason}</b>
                      <span className="cell-soft mono">{w.id.slice(-8)}</span>
                      <StatusBadge status={w.status} withIcon={false} />
                    </div>
                    <div className="cell-soft" style={{ marginTop: 2 }}>
                      {formatDateTime(w.start)} → {formatDateTime(w.end)} · {formatDuration(w.end - w.start)}
                    </div>
                  </div>
                  <ChevronDown size={17} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: 'var(--text-faint)' }} />
                </button>
                {open && (
                  <div style={{ padding: '0 20px 18px', borderTop: '1px solid var(--border)', paddingTop: 14 }} className="fade-in">
                    <p style={{ fontSize: 13.5, marginBottom: 12 }}><span style={{ color: 'var(--text-soft)' }}>Reason: </span>{w.reason}</p>
                    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 14 }}>
                      <div><span className="stat-label">Access start</span><b style={{ display: 'block', fontSize: 13.5 }}>{formatDateTime(w.start)}</b></div>
                      <div><span className="stat-label">Access end</span><b style={{ display: 'block', fontSize: 13.5 }}>{formatDateTime(w.end)}</b></div>
                      <div><span className="stat-label">Duration</span><b style={{ display: 'block', fontSize: 13.5 }}>{formatDuration(w.end - w.start)}</b></div>
                      {w.revokedAt && <div><span className="stat-label">Revoked at</span><b style={{ display: 'block', fontSize: 13.5 }}>{formatDateTime(w.revokedAt)}</b></div>}
                    </div>

                    {winChanges.length > 0 && (
                      <div style={{ marginBottom: 14 }}>
                        <span className="stat-label" style={{ display: 'block', marginBottom: 8 }}>Window modification history</span>
                        <div className="timeline">
                          {winChanges.map((ch) => (
                            <div key={ch.id} className="timeline-item">
                              <div className="timeline-dot" style={{ background: ch.actionPerformed === 'REVOKED' ? 'var(--danger)' : 'var(--primary)' }} />
                              <b style={{ fontSize: 13 }}>{ch.actionPerformed}</b>
                              <div className="cell-soft">
                                Performed by {ch.performedBy?.fullName || 'Administrator'}
                                {ch.newValues?.revocationReason ? ` — ${ch.newValues.revocationReason}` : ''}
                              </div>
                              <div className="timeline-time">{formatDateTime(ch.timestamp)}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <span className="stat-label" style={{ display: 'block', marginBottom: 8 }}>Access attempts for this user</span>
                    {attempts.length === 0 ? (
                      <p className="cell-soft">No attempts recorded.</p>
                    ) : (
                      <div className="timeline">
                        {attempts.slice(0, 6).map((l) => (
                          <div key={l.id} className="timeline-item">
                            <div className="timeline-dot" style={{ background: l.status === 'GRANTED' ? 'var(--success)' : l.status === 'REVOKED' ? 'var(--danger)' : 'var(--warning)' }} />
                            <b style={{ fontSize: 13 }}>{l.resource} — {l.action.replaceAll('_', ' ')}</b>
                            <div className="cell-soft">{l.reason}</div>
                            <div className="timeline-time">{formatDateTime(l.date)}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title"><FileClock size={17} /> Request &amp; Window Audit History</div>
            <div className="card-sub">Creation, edits, revocations and removals recorded in MongoDB.</div>
          </div>
        </div>
        {history.length === 0 ? (
          <p className="cell-soft">No access window change events recorded yet.</p>
        ) : (
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  {isAdmin && <th>User</th>}
                  <th>Action</th>
                  <th>Performed By</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="cell-soft">{formatDateTime(h.timestamp)}</td>
                    {isAdmin && (
                      <td>
                        <div className="cell-strong">{h.userName || '—'}</div>
                        <div className="cell-soft">{h.userEmail || ''}</div>
                      </td>
                    )}
                    <td>
                      <StatusBadge
                        status={h.actionPerformed === 'REVOKED' || h.actionPerformed === 'DELETED' ? 'REVOKED' : h.actionPerformed === 'CREATED' ? 'ACTIVE' : 'UPCOMING'}
                        withIcon={false}
                      />
                      <span className="cell-soft" style={{ marginLeft: 8 }}>{h.actionPerformed}</span>
                    </td>
                    <td className="cell-soft">{h.performedBy?.fullName || 'Administrator'}</td>
                    <td className="cell-soft" style={{ maxWidth: 320 }}>
                      {h.newValues?.description || h.previousValues?.description || h.newValues?.revocationReason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
