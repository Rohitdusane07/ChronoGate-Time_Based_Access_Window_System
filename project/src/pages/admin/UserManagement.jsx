import { useEffect, useMemo, useState } from 'react';
import {
  Search, Plus, Edit3, Ban, Eye, ChevronLeft, ChevronRight, Users, ArrowUpDown, ShieldCheck,
} from 'lucide-react';
import { useAppData } from '@/context/AppDataContext';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import WindowFormModal from '@/components/modals/WindowFormModal';
import WindowDetailsModal from '@/components/modals/WindowDetailsModal';
import { initials, formatDateTime, formatDuration } from '@/utils/helpers';

const PAGE_SIZE = 6;

export default function UserManagement() {
  const { users, currentWindowFor, updateUser, updateUserStatus, revokeWindow, loading, error } = useAppData();
  const { user: me } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState('fullName');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const [viewUser, setViewUser] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [assignFor, setAssignFor] = useState(null);
  const [revokeFor, setRevokeFor] = useState(null);
  const [detailsWin, setDetailsWin] = useState(null);

  const roles = ['USER', 'ADMIN'];

  const filtered = useMemo(() => {
    let list = users.filter((u) => {
      const q = search.trim().toLowerCase();
      const matchQ = !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchStatus = statusFilter === 'ALL' || u.accessStatus === statusFilter;
      return matchQ && matchRole && matchStatus;
    });
    list = [...list].sort((a, b) => {
      const av = a[sortKey] ?? '';
      const bv = b[sortKey] ?? '';
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [users, search, roleFilter, statusFilter, sortKey, sortDir]);

  useEffect(() => { setPage(1); }, [search, roleFilter, statusFilter]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const sortBy = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };
  const SortTh = ({ label, k }) => (
    <th className="sortable" onClick={() => sortBy(k)}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>{label} <ArrowUpDown size={11} /></span>
    </th>
  );

  const openEdit = (u) => {
    setEditUser(u);
    setEditForm({
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      department: u.department || '—',
      accountStatus: u.accountStatus || 'ACTIVE',
    });
  };

  const saveEdit = async () => {
    if (!editForm.fullName.trim() || !editForm.email.trim()) {
      toast('Name and email are required.', 'error');
      return;
    }
    setSavingEdit(true);
    const res = await updateUser(editUser.id, editForm);
    setSavingEdit(false);
    if (!res.ok) {
      toast(res.error || 'Failed to update user.', 'error');
      return;
    }
    toast(`User ${editForm.fullName} updated.`, 'success');
    setEditUser(null);
  };

  const toggleAccountStatus = async (u) => {
    const nextStatus = u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const res = await updateUserStatus(u.id, nextStatus);
    if (!res.ok) {
      toast(res.error || 'Failed to update account status.', 'error');
      return;
    }
    toast(`${u.fullName}'s account is now ${nextStatus}.`, 'success');
  };

  const confirmRevoke = async () => {
    const win = currentWindowFor(revokeFor.id);
    if (!win) {
      toast('This user has no access window to revoke.', 'warning');
      setRevokeFor(null);
      return;
    }
    const res = await revokeWindow(win.id);
    if (!res.ok) {
      toast(res.error || 'Failed to revoke access.', 'error');
      setRevokeFor(null);
      return;
    }
    toast(`Access revoked for ${revokeFor.fullName}.`, 'success');
    setRevokeFor(null);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>User Management</h1>
          <p className="sub">Manage accounts, roles and assigned access windows.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setAssignFor({})}>
          <Plus size={15} /> Assign access
        </button>
      </div>

      {error && (
        <div className="card mb-16" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '12px 16px', fontSize: 13.5, fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div className="grid grid-3 mb-24">
        <StatCard icon={Users} label="Total Users" value={users.length} tone="primary" />
        <StatCard icon={Eye} label="Active Now" value={users.filter((u) => u.accessStatus === 'ACTIVE').length} tone="success" />
        <StatCard icon={Ban} label="Revoked" value={users.filter((u) => u.accessStatus === 'REVOKED').length} tone="danger" />
      </div>

      <div className="card mb-16" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-box" style={{ flex: 1, minWidth: 220 }}>
          <Search size={15} />
          <input className="input" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" style={{ width: 150 }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="ALL">All roles</option>
          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="select" style={{ width: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All statuses</option>
          {['ACTIVE', 'UPCOMING', 'EXPIRED', 'REVOKED', 'NONE'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading && users.length === 0 ? (
        <div className="card"><div className="skeleton" style={{ height: 180 }} /></div>
      ) : paged.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Users}
            title="No users found"
            message="No users match your search or filters. Try clearing them."
            action={<button className="btn btn-outline" onClick={() => { setSearch(''); setRoleFilter('ALL'); setStatusFilter('ALL'); }}>Clear filters</button>}
          />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <SortTh label="User ID" k="id" />
                <th>Avatar</th>
                <SortTh label="Full Name" k="fullName" />
                <SortTh label="Email" k="email" />
                <SortTh label="Role" k="role" />
                <SortTh label="Access Status" k="accessStatus" />
                <th>Assigned Window</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((u) => {
                const win = currentWindowFor(u.id);
                return (
                  <tr key={u.id}>
                    <td className="mono cell-soft">{u.id.slice(-8)}</td>
                    <td><span className="avatar" style={{ background: u.avatarColor || '#3B82F6' }}>{initials(u.fullName)}</span></td>
                    <td className="cell-strong">
                      {u.fullName}
                      {u.id === me.id && <span className="badge badge-primary" style={{ marginLeft: 8 }}>YOU</span>}
                      {u.accountStatus && u.accountStatus !== 'ACTIVE' && (
                        <span className="badge badge-danger" style={{ marginLeft: 6 }}>{u.accountStatus}</span>
                      )}
                    </td>
                    <td className="cell-soft">{u.email}</td>
                    <td><span className="badge badge-violet">{u.role}</span></td>
                    <td><StatusBadge status={u.accessStatus} withIcon={false} /></td>
                    <td className="cell-soft">
                      {win ? `${formatDateTime(win.start)} → ${formatDuration(win.end - win.start)}` : 'No window'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-ghost btn-sm" title="View details" onClick={() => setViewUser(u)}><Eye size={14} /></button>
                        <button className="btn btn-ghost btn-sm" title="Edit user" onClick={() => openEdit(u)}><Edit3 size={14} /></button>
                        {u.id !== me.id && (
                          <button
                            className="btn btn-ghost btn-sm"
                            title={u.accountStatus === 'ACTIVE' ? 'Suspend account' : 'Activate account'}
                            onClick={() => toggleAccountStatus(u)}
                          >
                            <ShieldCheck size={14} />
                          </button>
                        )}
                        {win ? (
                          <button className="btn btn-ghost btn-sm" title="View window" onClick={() => setDetailsWin(win)}><ChevronRight size={14} /></button>
                        ) : (
                          <button className="btn btn-ghost btn-sm" title="Assign access" onClick={() => setAssignFor({ userId: u.id })}><Plus size={14} /></button>
                        )}
                        <button className="btn btn-ghost btn-sm" title="Revoke access" style={{ color: 'var(--danger)' }} onClick={() => setRevokeFor(u)}><Ban size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />

      <Modal open={!!viewUser} title="User Details" onClose={() => setViewUser(null)}
        footer={<button className="btn btn-primary" onClick={() => setViewUser(null)}>Close</button>}>
        {viewUser && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
              <span className="avatar avatar-lg" style={{ background: viewUser.avatarColor }}>{initials(viewUser.fullName)}</span>
              <div>
                <b style={{ fontSize: 16 }}>{viewUser.fullName}</b>
                <div className="cell-soft">{viewUser.email}</div>
              </div>
            </div>
            {[
              ['User ID', viewUser.id],
              ['Role', viewUser.role],
              ['Account status', viewUser.accountStatus || 'ACTIVE'],
              ['Department', viewUser.department || '—'],
              ['Phone', viewUser.phone || '—'],
              ['Access status', viewUser.accessStatus],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, borderBottom: '1px dashed var(--border)', paddingBottom: 8, marginBottom: 8 }}>
                <span style={{ color: 'var(--text-soft)' }}>{k}</span><b>{v}</b>
              </div>
            ))}
            {(() => {
              const w = currentWindowFor(viewUser.id);
              return w ? (
                <div style={{ marginTop: 10, fontSize: 13.5 }}>
                  <span style={{ color: 'var(--text-soft)' }}>Assigned window: </span>
                  <b>{formatDateTime(w.start)} → {formatDateTime(w.end)}</b> <StatusBadge status={w.status} withIcon={false} />
                </div>
              ) : null;
            })()}
          </div>
        )}
      </Modal>

      <Modal open={!!editUser} title="Edit User" onClose={() => setEditUser(null)}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setEditUser(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={saveEdit} disabled={savingEdit}>
              {savingEdit ? 'Saving…' : 'Save changes'}
            </button>
          </>
        }>
        {editUser && (
          <>
            <div className="field">
              <label>Full name</label>
              <input className="input" value={editForm.fullName} onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))} />
            </div>
            <div className="field">
              <label>Email</label>
              <input className="input" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="field">
                <label>Role</label>
                <select className="select" value={editForm.role} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}>
                  {['USER', 'ADMIN'].map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Account status</label>
                <select className="select" value={editForm.accountStatus} onChange={(e) => setEditForm((f) => ({ ...f, accountStatus: e.target.value }))}>
                  {['ACTIVE', 'SUSPENDED', 'INACTIVE'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label>Department</label>
              <input className="input" value={editForm.department} onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))} />
            </div>
          </>
        )}
      </Modal>

      {assignFor !== null && (
        <WindowFormModal open defaultUserId={assignFor.userId} onClose={() => setAssignFor(null)} />
      )}

      <WindowDetailsModal open={!!detailsWin} onClose={() => setDetailsWin(null)} window={detailsWin} />

      <ConfirmDialog
        open={!!revokeFor}
        title="Revoke access?"
        message={revokeFor ? `This will immediately revoke ${revokeFor.fullName}'s current access window. They will lose access right away.` : ''}
        confirmLabel="Revoke access"
        onConfirm={confirmRevoke}
        onCancel={() => setRevokeFor(null)}
      />
    </div>
  );
}

function Pagination({ page, pageSize, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <span>Page {page} of {pages} · {total} users</span>
      <div className="page-btns">
        <button className="page-btn" disabled={page === 1} onClick={() => onPage(page - 1)}><ChevronLeft size={15} /></button>
        {Array.from({ length: pages }, (_, i) => (
          <button key={i} className={`page-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => onPage(i + 1)}>{i + 1}</button>
        ))}
        <button className="page-btn" disabled={page === pages} onClick={() => onPage(page + 1)}><ChevronRight size={15} /></button>
      </div>
    </div>
  );
}
