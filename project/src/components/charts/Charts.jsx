import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';

const GRANTED = '#10B981';
const DENIED = '#F43F5E';
const PRIMARY = '#1E3A8A';
const CYAN = '#60A5FA';
const WARNING = '#F59E0B';
const VIOLET = '#6366F1';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label !== undefined && <div className="tip-title">{label}</div>}
      {payload.map((p) => (
        <div key={p.dataKey || p.name} className="tip-row">
          <span className="tip-dot" style={{ background: p.color || p.payload?.fill }} />
          {p.name}: <b style={{ color: 'var(--text)' }}>{p.value}</b>
        </div>
      ))}
    </div>
  );
}

const axisStyle = { fontSize: 11.5, fill: 'var(--text-faint)' };

export function AccessActivityChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GRANTED} stopOpacity={0.35} />
            <stop offset="100%" stopColor={GRANTED} stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="dGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={DENIED} stopOpacity={0.35} />
            <stop offset="100%" stopColor={DENIED} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" vertical={false} />
        <XAxis dataKey="day" tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="granted" name="Granted" stroke={GRANTED} strokeWidth={2.2} fill="url(#gGrad)" />
        <Area type="monotone" dataKey="denied" name="Denied" stroke={DENIED} strokeWidth={2.2} fill="url(#dGrad)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

const STATUS_COLORS = { Active: '#10B981', Upcoming: '#F59E0B', Expired: '#64748F', Revoked: '#EF4444' };

export function StatusDistributionChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={62}
          outerRadius={98}
          paddingAngle={3}
          strokeWidth={0}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={STATUS_COLORS[d.name] || PRIMARY} />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function WeeklyActivityChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={5}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" vertical={false} />
        <XAxis dataKey="day" tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis tick={axisStyle} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--grid-line)' }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="logins" name="Logins" fill={PRIMARY} radius={[5, 5, 0, 0]} maxBarSize={26} />
        <Bar dataKey="accessChecks" name="Access checks" fill={CYAN} radius={[5, 5, 0, 0]} maxBarSize={26} />
        <Bar dataKey="denied" name="Denied" fill={DENIED} radius={[5, 5, 0, 0]} maxBarSize={26} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export { VIOLET, PRIMARY, CYAN };
