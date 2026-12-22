// Recharts wrappers with one consistent look.
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatPKR } from '../../utils/format';
import { useTheme } from '../../context/ThemeContext';

export const CHART_COLORS = {
  navy: '#164a40',
  sky: '#2ccdb5',
  soft: '#ade5da',
  green: '#10b981',
  orange: '#f59e0b',
  red: '#f43f5e',
  slate: '#cbd5e1',
};

const PALETTE = ['#117466', '#1ec2ad', '#4fe0cb', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#14b8a6', '#64748b', '#ade5da'];

// Grid, axis and main-series colours for the current light/dark theme
const CHART_THEME = {
  light: { grid: '#e6f1ee', tick: '#64748b', cursor: '#eff8f6', primary: '#164a40', empty: '#e2e8f0' },
  dark: { grid: '#1d3a36', tick: '#8aa39f', cursor: '#142d2a', primary: '#7ad6c6', empty: '#1d3a36' },
};
function useChartTheme() {
  const { theme } = useTheme();
  const t = CHART_THEME[theme];
  return { ...t, axis: { tick: { fontSize: 12, fill: t.tick }, axisLine: false, tickLine: false } };
}

const compactPKR = (v) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : v);

function ChartTooltip({ active, payload, label, currency = true }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-surface px-3 py-2.5 text-xs shadow-[var(--shadow-pop)]">
      {label && <p className="mb-1.5 font-semibold text-slate-800">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-slate-600">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span>{p.name}:</span>
          <span className="font-semibold text-slate-900">{currency ? formatPKR(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

const legendFormatter = (v) => <span className="text-xs text-slate-600">{v}</span>;

export function IncomeExpenseChart({ data, height = 280 }) {
  const t = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} barGap={4} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={t.grid} />
        <XAxis dataKey="label" {...t.axis} />
        <YAxis {...t.axis} tickFormatter={compactPKR} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: t.cursor }} />
        <Legend iconType="circle" iconSize={8} formatter={legendFormatter} wrapperStyle={{ paddingTop: 8 }} />
        <Bar dataKey="income" name="Fee Income" fill={t.primary} radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Bar dataKey="expense" name="Expenses" fill={CHART_COLORS.sky} radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function EnrollmentChart({ data, height = 260 }) {
  const t = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="enrollFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.primary} stopOpacity={0.18} />
            <stop offset="100%" stopColor={t.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={t.grid} />
        <XAxis dataKey="label" {...t.axis} />
        <YAxis {...t.axis} allowDecimals={false} />
        <Tooltip content={<ChartTooltip currency={false} />} />
        <Legend iconType="circle" iconSize={8} formatter={legendFormatter} wrapperStyle={{ paddingTop: 8 }} />
        <Area type="monotone" dataKey="active" name="Active students" stroke={t.primary} strokeWidth={2.2} fill="url(#enrollFill)" />
        <Area type="monotone" dataKey="admissions" name="New admissions" stroke={CHART_COLORS.sky} strokeWidth={2.2} fill="transparent" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, height = 200, currency = true, centerLabel, centerValue }) {
  const t = useChartTheme();
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={total ? data : [{ name: 'No data', value: 1, color: t.empty }]} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={total ? 2 : 0} stroke="none">
            {(total ? data : [{ color: t.empty }]).map((d, i) => (
              <Cell key={d.name || i} fill={d.color || PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          {total > 0 && <Tooltip content={<ChartTooltip currency={currency} />} />}
        </PieChart>
      </ResponsiveContainer>
      {(centerLabel || centerValue) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{centerLabel}</span>
          <span className="text-base font-semibold text-slate-900">{centerValue}</span>
        </div>
      )}
    </div>
  );
}

export function HorizontalBarChart({ data, dataKey = 'value', height = 260, currency = true, color }) {
  const t = useChartTheme();
  const barColor = color || t.primary;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={t.grid} />
        <XAxis type="number" {...t.axis} tickFormatter={currency ? compactPKR : undefined} />
        <YAxis type="category" dataKey="name" {...t.axis} width={130} />
        <Tooltip content={<ChartTooltip currency={currency} />} cursor={{ fill: t.cursor }} />
        <Bar dataKey={dataKey} name="Amount" radius={[0, 6, 6, 0]} maxBarSize={18}>
          {data.map((d, i) => (
            <Cell key={d.name} fill={d.color || (color === 'palette' ? PALETTE[i % PALETTE.length] : barColor)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export { PALETTE };
