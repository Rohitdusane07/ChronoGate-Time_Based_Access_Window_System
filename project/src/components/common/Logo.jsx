import { ShieldCheck } from 'lucide-react';

export default function Logo({ collapsed = false }) {
  return (
    <div className="sidebar-logo">
      <div className="logo-mark">
        <ShieldCheck size={21} strokeWidth={2.2} />
      </div>
      {!collapsed && (
        <div className="logo-text">
          <b>ChronoGate</b>
          <span>Time-based access control</span>
        </div>
      )}
    </div>
  );
}
