import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search, FileDown, ScrollText, Activity, ShieldAlert, Ban, ListFilter,
} from 'lucide-react';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';

const PAGE_SIZE = 9;

export default function AccessLogs() {
  const { logs, loading, error } = useAppData();
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const scoped = useMemo(
    () => (user.role === 'ADMIN' ? logs : logs.filter((l) => l.userId === user.id)),
    [logs, user]
  );

  const filtered = useMemo(() => {
    return scoped.filter((l) => {
      const q = search.trim().toLowerCase();
      const matchQ = !q || l.userName.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.resource.toLowerCase().includes(q) || l.reason.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || l.status === statusFilter;
      const matchFrom = !fromDate || l.date >= new Date(`${fromDate}T00:00`).getTime();
      const matchTo = !toDate || l.date <= new Date(`${toDate}T23:59`).getTime();
      return matchQ && matchStatus && matchFrom && matchTo;
    });
  }, [scoped, search, statusFilter, fromDate, toDate]);

  useEffect(() => { setPage(1); }, [search, statusFilter, fromDate, toDate]);

  const sorted = [...filtered].sort((a, b) => b.date - a.date);
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const exportCsv = () => {
    if (sorted.length === 0) {
      toast('Nothing to export — no logs match the current filters.', 'warning');
      return;
    }
    const header = ['Log ID', 'User', 'Email', 'Resource', 'Action', 'Status', 'Reason', 'Date', 'Time', 'IP Address'];
    const rows = sorted.map((l) => [
      l.id, l.userName, l.email, l.resource, l.action, l.status,
      l.reason.replace(/"/g, '""'),
      new Date(l.date).toLocaleDateString('en-US'),
      new Date(l.date).toLocaleTimeString('en-US'),
      l.ip,
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronogate-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Exported ${sorted.length} log entries to CSV.`, 'success');
  };

  const counts = {
    granted: scoped.filter((l) => l.status === 'GRANTED').length,
    denied: scoped.filter((l) => l.status === 'DENIED').length,
    revoked: scoped.filter((l) => l.status === 'REVOKED').length,
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Access Logs</h1>
          <p className="sub">Security audit trail of grants, denials, revocations and sign-ins.</p>
        </div>
        <button className="btn btn-primary" onClick={exportCsv}>
          <FileDown size={15} /> Export CSV
        </button>
      </div>

      {error && (
        <div className="card mb-16" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '12px 16px', fontSize: 13.5, fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div className="grid grid-3 mb-16" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}><Activity size={20} /></div>
          <div><div className="stat-value" style={{ color: 'var(--success)' }}>{counts.granted}</div><div className="stat-label">Granted</div></div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}><ShieldAlert size={20} /></div>
          <div><div className="stat-value" style={{ color: 'var(--danger)' }}>{counts.denied}</div><div className="stat-label">Denied</div></div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}><Ban size={20} /></div>
          <div><div className="stat-value" style={{ color: 'var(--warning)' }}>{counts.revoked}</div><div className="stat-label">Revoked</div></div>
        </div>
      </div>

      <div className="card mb-16" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-box" style={{ flex: 1, minWidth: 200 }}>
          <Search size={15} />
          <input className="input" placeholder="Search user, email or resource…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" style={{ width: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All activity</option>
          <option value="GRANTED">Access granted</option>
          <option value="DENIED">Access denied</option>
          <option value="REVOKED">Revoked access</option>
        </select>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--text-soft)' }}>
          <ListFilter size={14} />
          <input type="date" className="input" style={{ width: 140 }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <span>to</span>
          <input type="date" className="input" style={{ width: 140 }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
      </div>

      {loading && scoped.length === 0 ? (
        <div className="card"><div className="skeleton" style={{ height: 180 }} /></div>
      ) : paged.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ScrollText}
            title="No log entries"
            message="No access events match your filters. Try widening the date range or clearing filters."
            action={<button className="btn btn-outline" onClick={() => { setSearch(''); setStatusFilter('ALL'); setFromDate(''); setToDate(''); }}>Clear filters</button>}
          />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table" style={{ minWidth: 940 }}>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Resource</th>
                <th>Action</th>
                <th>Date</th>
                <th>Time</th>
                <th>IP Address</th>
                <th>Status</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((l) => (
                <tr key={l.id}>
                  <td className="cell-strong">{l.userName}</td>
                  <td className="cell-soft">{l.email}</td>
                  <td>{l.resource}</td>
                  <td className="cell-soft">{l.action.replaceAll('_', ' ')}</td>
                  <td className="cell-soft">{new Date(l.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                  <td className="cell-soft">{new Date(l.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="mono cell-soft">{l.ip}</td>
                  <td><StatusBadge status={l.status} withIcon={false} /></td>
                  <td className="cell-soft" style={{ maxWidth: 200 }}>{l.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pageSize={PAGE_SIZE} total={sorted.length} onPage={setPage} />
    </div>
  );
}
