import Modal from '@/components/common/Modal';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime, formatDuration } from '@/utils/helpers';

export default function WindowDetailsModal({ open, onClose, window: win }) {
  if (!win) return null;
  const rows = [
    ['Window ID', <span key="id" className="mono">{win.id}</span>],
    ['Status', <StatusBadge key="st" status={win.status} />],
    ['Start', formatDateTime(win.start)],
    ['End', formatDateTime(win.end)],
    ['Duration', formatDuration(win.end - win.start)],
    ['Created', formatDateTime(win.createdAt)],
    ...(win.revokedAt ? [['Revoked at', formatDateTime(win.revokedAt)]] : []),
  ];
  return (
    <Modal
      open={open}
      title="Access Window Details"
      onClose={onClose}
      footer={<button className="btn btn-primary" onClick={onClose}>Close</button>}
    >
      <div style={{ marginBottom: 14 }}>
        <b style={{ fontSize: 15 }}>{win.userName}</b>
        <div className="cell-soft">{win.userEmail}</div>
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {rows.map(([label, val]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 13.5, borderBottom: '1px dashed var(--border)', paddingBottom: 8 }}>
            <span style={{ color: 'var(--text-soft)' }}>{label}</span>
            <b style={{ textAlign: 'right' }}>{val}</b>
          </div>
        ))}
      </div>
      <div className="mt-16">
        <span style={{ fontSize: 12.5, color: 'var(--text-soft)', display: 'block', marginBottom: 4 }}>Description</span>
        <p style={{ fontSize: 13.5 }}>{win.reason}</p>
      </div>
    </Modal>
  );
}
