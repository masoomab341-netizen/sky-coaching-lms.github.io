import { cn } from '../../utils/format';

const ACCENTS = {
  navy: 'bg-gradient-to-br from-brand-500 to-brand-400 text-brand-950 shadow-md shadow-brand-500/30',
  sky: 'bg-accent-100 text-accent-600',
  green: 'bg-emerald-100 text-emerald-700',
  orange: 'bg-amber-100 text-amber-700',
  red: 'bg-rose-100 text-rose-700',
  violet: 'bg-violet-100 text-violet-700',
  slate: 'bg-slate-100 text-slate-700',
};

export default function StatCard({ label, value, icon: Icon, accent = 'navy', hint, trend, onClick, className }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'card group flex w-full items-start justify-between gap-3 p-5 text-left transition',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-slate-500">{label}</p>
        <p className="mt-2 truncate text-[24px] font-extrabold tracking-tight text-slate-900">{value}</p>
        {(hint || trend) && (
          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
            {trend && <span className={cn('font-semibold', trend.positive ? 'text-emerald-600' : 'text-rose-600')}>{trend.label}</span>}
            {hint}
          </p>
        )}
      </div>
      {Icon && (
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', ACCENTS[accent])}>
          <Icon className="h-5 w-5" />
        </span>
      )}
    </Tag>
  );
}
