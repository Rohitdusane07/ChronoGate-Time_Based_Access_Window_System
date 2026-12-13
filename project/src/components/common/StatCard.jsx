export default function StatCard({ icon: Icon, label, value, tone = 'primary', suffix }) {
  const tones = {
    primary: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
    secondary: { bg: 'var(--secondary-soft)', color: 'var(--secondary)' },
    success: { bg: 'var(--success-soft)', color: 'var(--success)' },
    warning: { bg: 'var(--warning-soft)', color: 'var(--warning)' },
    danger: { bg: 'var(--danger-soft)', color: 'var(--danger)' },
    violet: { bg: 'var(--violet-soft)', color: 'var(--violet)' },
  };
  const t = tones[tone] || tones.primary;
  return (
    <div className="card card-hover stat-card">
      <div className="stat-icon" style={{ background: t.bg, color: t.color }}>
        <Icon size={21} />
      </div>
      <div>
        <div className="stat-value" style={{ color: t.color }}>
          {value}
          {suffix && <span style={{ fontSize: 13, fontWeight: 600, marginLeft: 4, color: 'var(--text-soft)' }}>{suffix}</span>}
        </div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
