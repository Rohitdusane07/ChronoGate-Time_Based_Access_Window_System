import { useNow } from '@/hooks/useNow';
import { useAuth } from '@/context/AuthContext';
import { formatDateTime, formatDuration } from '@/utils/helpers';
import StatusBadge from '@/components/common/StatusBadge';

export default function AccessStatusHero({ window: win }) {
  const { serverOffset } = useAuth();
  const now = useNow(1000, serverOffset);

  const statusSlug = (win?.status || 'NONE').toLowerCase();

  if (!win) {
    return (
      <div className="card access-hero hero-none mb-24">
        <div className="access-hero-main">
          <StatusBadge status="NONE" />
          <h2>No access window assigned</h2>
          <p style={{ color: 'var(--text-soft)', fontSize: 13.5 }}>
            Contact your administrator to get an access window scheduled for your account.
          </p>
        </div>
      </div>
    );
  }

  const isActive = win.status === 'ACTIVE';
  const isUpcoming = win.status === 'UPCOMING';
  const target = isActive ? win.end : isUpcoming ? win.start : win.end;
  const remaining = target - now;
  const total = win.end - win.start;
  const pct = isActive ? Math.max(0, Math.min(100, ((now - win.start) / total) * 100)) : isUpcoming ? 0 : 100;

  const R = 62;
  const C = 2 * Math.PI * R;
  const ringColor = isActive ? 'var(--success)' : isUpcoming ? 'var(--warning)' : 'var(--danger)';

  return (
    <div className={`card access-hero hero-${statusSlug} mb-24`}>
      <div className="access-hero-main">
        <StatusBadge status={win.status} />
        <h2>
          {isActive && 'Access is active'}
          {isUpcoming && 'Access scheduled'}
          {win.status === 'EXPIRED' && 'Access window expired'}
          {win.status === 'REVOKED' && 'Access revoked'}
        </h2>
        <p style={{ color: 'var(--text-soft)', fontSize: 13.5 }}>{win.reason}</p>
        <div className="hero-times">
          <div className="hero-time">
            <span>Starts</span>
            <b>{formatDateTime(win.start)}</b>
          </div>
          <div className="hero-time">
            <span>Ends</span>
            <b>{formatDateTime(win.end)}</b>
          </div>
          <div className="hero-time">
            <span>Duration</span>
            <b>{formatDuration(win.end - win.start)}</b>
          </div>
          <div className="hero-time">
            <span>{isActive ? 'Remaining' : isUpcoming ? 'Starts in' : 'Status'}</span>
            <b>
              {isActive && formatDuration(remaining)}
              {isUpcoming && formatDuration(remaining)}
              {(win.status === 'EXPIRED' || win.status === 'REVOKED') && '—'}
            </b>
          </div>
        </div>
        <div className="mt-16">
          <div className="progress-track" style={{ maxWidth: 480 }}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="countdown-ring">
        <svg width="148" height="148" viewBox="0 0 148 148">
          <circle cx="74" cy="74" r={R} fill="none" stroke="var(--primary-soft)" strokeWidth="9" />
          <circle
            cx="74" cy="74" r={R} fill="none"
            stroke={ringColor}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct / 100)}
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>
        <div className="ring-center">
          <span className="ring-value">{isActive ? formatDuration(remaining) : isUpcoming ? formatDuration(remaining) : '—'}</span>
          <span className="ring-label">{isActive ? 'remaining' : isUpcoming ? 'until start' : win.status.toLowerCase()}</span>
        </div>
      </div>
    </div>
  );
}
