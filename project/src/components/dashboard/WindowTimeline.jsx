import { Clock, Ban, Activity, XCircle } from 'lucide-react';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDateTime, formatDuration } from '@/utils/helpers';

const ICONS = {
  UPCOMING: Clock,
  ACTIVE: Activity,
  EXPIRED: XCircle,
  REVOKED: Ban,
};

const COLORS = {
  UPCOMING: 'var(--warning)',
  ACTIVE: 'var(--success)',
  EXPIRED: 'var(--text-faint)',
  REVOKED: 'var(--danger)',
};

export default function WindowTimeline({ windows }) {
  const sorted = [...windows].sort((a, b) => b.start - a.start);
  if (!sorted.length) return null;

  return (
    <div className="timeline">
      {sorted.map((w) => {
        const Icon = ICONS[w.status] || Clock;
        return (
          <div key={w.id} className="timeline-item">
            <div className="timeline-dot" style={{ background: COLORS[w.status] }}>
              <Icon size={9} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <b style={{ fontSize: 13.5 }}>{w.userName || 'You'}</b>
              <StatusBadge status={w.status} withIcon={false} />
            </div>
            <div className="cell-soft" style={{ marginTop: 3 }}>{w.reason}</div>
            <div className="timeline-time">
              {formatDateTime(w.start)} → {formatDateTime(w.end)} · {formatDuration(w.end - w.start)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
