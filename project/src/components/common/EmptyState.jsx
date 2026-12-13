import { XCircle } from 'lucide-react';

export default function EmptyState({ title = 'Nothing here yet', message, icon: Icon = XCircle, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={26} />
      </div>
      <h4>{title}</h4>
      {message && <p>{message}</p>}
      {action && <div className="mt-16">{action}</div>}
    </div>
  );
}
