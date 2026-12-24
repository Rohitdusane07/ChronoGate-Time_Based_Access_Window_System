import { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import Modal from '@/components/common/Modal';
import StatusBadge from '@/components/common/StatusBadge';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { toLocalInputValue, toTimeInputValue } from '@/utils/helpers';

export default function WindowFormModal({ open, onClose, window: editWindow, defaultUserId = '' }) {
  const { users, addUserWindow, updateWindow } = useAppData();
  const { serverOffset } = useAuth();
  const toast = useToast();
  const assignableUsers = users;

  const [form, setForm] = useState({ userId: '', startDate: '', startTime: '', endDate: '', endTime: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (editWindow) {
        setForm({
          userId: editWindow.userId,
          startDate: toLocalInputValue(editWindow.start),
          startTime: toTimeInputValue(editWindow.start),
          endDate: toLocalInputValue(editWindow.end),
          endTime: toTimeInputValue(editWindow.end),
          reason: editWindow.reason || '',
        });
      } else {
        const now = Date.now() + serverOffset;
        const twoHoursLater = now + 2 * 60 * 60 * 1000;
        setForm({
          userId: defaultUserId || '',
          startDate: toLocalInputValue(now),
          startTime: toTimeInputValue(now),
          endDate: toLocalInputValue(twoHoursLater),
          endTime: toTimeInputValue(twoHoursLater),
          reason: '',
        });
      }
      setErrors({});
    }
  }, [open, editWindow, defaultUserId, serverOffset]);

  const previewStatus = useMemo(() => {
    if (!form.startDate || !form.startTime || !form.endDate || !form.endTime) return null;
    const start = new Date(`${form.startDate}T${form.startTime}`).getTime();
    const end = new Date(`${form.endDate}T${form.endTime}`).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
    const now = Date.now() + serverOffset;
    if (now < start) return 'UPCOMING';
    if (now >= end) return 'EXPIRED';
    return 'ACTIVE';
  }, [form.startDate, form.startTime, form.endDate, form.endTime, serverOffset]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const errs = {};
    if (!form.userId) errs.userId = 'Please select a user.';
    if (!form.startDate || !form.startTime) errs.start = 'Start date and time are required.';
    if (!form.endDate || !form.endTime) errs.end = 'End date and time are required.';
    if (!form.reason.trim()) errs.reason = 'Description is required.';
    const start = new Date(`${form.startDate}T${form.startTime}`).getTime();
    const end = new Date(`${form.endDate}T${form.endTime}`).getTime();
    if (!errs.start && !errs.end && end <= start) errs.end = 'End time must be after start time.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    const res = editWindow
      ? await updateWindow(editWindow.id, { userId: form.userId, start, end, reason: form.reason.trim() })
      : await addUserWindow({ userId: form.userId, start, end, reason: form.reason.trim() });
    setSubmitting(false);

    if (!res.ok) {
      setErrors({ submit: res.error || 'Failed to save access window.' });
      toast(res.error || 'Failed to save access window.', 'error');
      return;
    }

    toast(editWindow ? 'Access window updated.' : 'Access window created and saved.', 'success');
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editWindow ? 'Edit Access Window' : 'Create Access Window'}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" form="window-form" className="btn btn-primary" disabled={submitting}>
            <Save size={15} /> {submitting ? 'Saving…' : editWindow ? 'Save changes' : 'Save access window'}
          </button>
        </>
      }
    >
      <form id="window-form" onSubmit={submit} noValidate>
      {errors.submit && (
        <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '10px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
          {errors.submit}
        </div>
      )}

      <div className="field">
        <label>User</label>
        <select className={`select ${errors.userId ? 'input-error' : ''}`} value={form.userId} onChange={set('userId')}>
          <option value="">Select user…</option>
          {assignableUsers.map((u) => (
            <option key={u.id} value={u.id}>{u.fullName} — {u.email}</option>
          ))}
        </select>
        {errors.userId && <span className="error-text">{errors.userId}</span>}
      </div>

      <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-soft)' }}>Access start</label>
      <div className="form-row mb-8">
        <div className="field">
          <input type="date" className={`input ${errors.start ? 'input-error' : ''}`} value={form.startDate} onChange={set('startDate')} />
        </div>
        <div className="field">
          <input type="time" className={`input ${errors.start ? 'input-error' : ''}`} value={form.startTime} onChange={set('startTime')} />
        </div>
      </div>
      {errors.start && <div className="error-text mb-8" style={{ marginTop: -8 }}>{errors.start}</div>}

      <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-soft)' }}>Access end</label>
      <div className="form-row mb-8">
        <div className="field">
          <input type="date" className={`input ${errors.end ? 'input-error' : ''}`} value={form.endDate} onChange={set('endDate')} />
        </div>
        <div className="field">
          <input type="time" className={`input ${errors.end ? 'input-error' : ''}`} value={form.endTime} onChange={set('endTime')} />
        </div>
      </div>
      {errors.end && <div className="error-text mb-8" style={{ marginTop: -8 }}>{errors.end}</div>}

      {previewStatus && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: 12.5 }}>
          <span className="cell-soft">Initial status at current server time:</span>
          <StatusBadge status={previewStatus} withIcon={false} />
          {previewStatus === 'EXPIRED' && (
            <span style={{ color: 'var(--danger)' }}>End time is already in the past — choose a future end date/time.</span>
          )}
        </div>
      )}

      <div className="field">
        <label>Description / reason</label>
        <textarea
          className={`textarea ${errors.reason ? 'input-error' : ''}`}
          placeholder="Why is this access window being granted?"
          value={form.reason}
          onChange={set('reason')}
        />
        {errors.reason && <span className="error-text">{errors.reason}</span>}
      </div>
      </form>
    </Modal>
  );
}
