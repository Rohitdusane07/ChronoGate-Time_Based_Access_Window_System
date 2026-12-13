import Modal from '@/components/common/Modal';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime, formatDuration } from '@/utils/helpers';
import { ShieldCheck, ShieldAlert } from 'lucide-react';

export default function ProtectedResourceModal({ open, onClose, result, currentWindow, now }) {
  if (!open || !result) return null;

  const resource = result.resource;
  const payload = resource?.payload || {};
  const stillActive = currentWindow?.status === 'ACTIVE' && (!now || now < currentWindow.end);
  const remaining = currentWindow && now ? Math.max(0, currentWindow.end - now) : 0;

  return (
    <Modal
      open={open}
      title={resource?.name || 'Protected Resource'}
      onClose={onClose}
      wide
      footer={<button className="btn btn-primary" onClick={onClose}>Close</button>}
    >
      {!stillActive ? (
        <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '14px 16px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
          <ShieldAlert size={18} />
          <div>
            <div>Access locked in real time</div>
            <div style={{ fontSize: 12.5, fontWeight: 500, marginTop: 2 }}>
              Your access window is currently {currentWindow?.status || 'INACTIVE'}. Protected content is no longer available.
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success)', fontWeight: 600, fontSize: 13.5 }}>
              <ShieldCheck size={17} /> Verified by TimeGate server policy
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <StatusBadge status="ACTIVE" withIcon={false} />
              <span className="cell-soft mono">{formatDuration(remaining)} left</span>
            </div>
          </div>

          <p className="cell-soft" style={{ marginBottom: 14 }}>{resource?.description}</p>

          {payload.metrics && (
            <div className="grid grid-3 mb-16">
              {Object.entries(payload.metrics).map(([k, v]) => (
                <div key={k} className="card" style={{ padding: 12, boxShadow: 'none' }}>
                  <span className="stat-label">{k}</span>
                  <b style={{ display: 'block', fontSize: 16, marginTop: 4 }}>{String(v)}</b>
                </div>
              ))}
            </div>
          )}

          {payload.summary && (
            <div className="card mb-16" style={{ padding: 14, boxShadow: 'none' }}>
              <span className="stat-label">Telemetry Summary</span>
              <p style={{ marginTop: 4, fontSize: 13.5 }}>{payload.summary}</p>
            </div>
          )}

          {Array.isArray(payload.documents) && (
            <div style={{ display: 'grid', gap: 8 }}>
              {payload.documents.map((doc) => (
                <div key={doc.title} className="card" style={{ padding: '12px 14px', boxShadow: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b className="mono" style={{ fontSize: 13.5 }}>{doc.title}</b>
                    <div className="cell-soft">Updated {doc.updated}</div>
                  </div>
                  <span className="badge badge-warning">{doc.classification}</span>
                </div>
              ))}
            </div>
          )}

          {Array.isArray(payload.reports) && (
            <div style={{ display: 'grid', gap: 8 }}>
              {payload.reports.map((rep) => (
                <div key={rep.name} className="card" style={{ padding: '12px 14px', boxShadow: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b className="mono" style={{ fontSize: 13.5 }}>{rep.name}</b>
                  <span className="badge badge-primary">{rep.quarter}</span>
                </div>
              ))}
            </div>
          )}

          {payload.vaultStatus && (
            <div className="card" style={{ padding: 14, boxShadow: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span className="cell-soft">Vault Status</span>
                <b style={{ color: 'var(--success)' }}>{payload.vaultStatus}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="cell-soft">Protected Files Available</span>
                <b>{payload.filesCount}</b>
              </div>
            </div>
          )}

          {currentWindow && (
            <div className="cell-soft" style={{ marginTop: 14, fontSize: 12 }}>
              Authorized window: {formatDateTime(currentWindow.start)} → {formatDateTime(currentWindow.end)}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
