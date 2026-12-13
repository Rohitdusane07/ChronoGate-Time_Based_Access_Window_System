import { Activity, Clock, Ban, XCircle, HelpCircle } from 'lucide-react';

const MAP = {
  ACTIVE: { cls: 'badge-success', icon: Activity, label: 'ACTIVE' },
  UPCOMING: { cls: 'badge-warning', icon: Clock, label: 'UPCOMING' },
  EXPIRED: { cls: 'badge-neutral', icon: XCircle, label: 'EXPIRED' },
  REVOKED: { cls: 'badge-danger', icon: Ban, label: 'REVOKED' },
  GRANTED: { cls: 'badge-success', icon: Activity, label: 'GRANTED' },
  DENIED: { cls: 'badge-danger', icon: XCircle, label: 'DENIED' },
  NONE: { cls: 'badge-neutral', icon: HelpCircle, label: 'NO WINDOW' },
};

export default function StatusBadge({ status, withIcon = true }) {
  const conf = MAP[status] || MAP.NONE;
  const Icon = conf.icon;
  return (
    <span className={`badge ${conf.cls}`}>
      {withIcon && <Icon size={12} />}
      {conf.label}
    </span>
  );
}
