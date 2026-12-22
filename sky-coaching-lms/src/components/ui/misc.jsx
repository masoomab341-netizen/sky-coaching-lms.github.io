// Small presentational building blocks shared across pages.
import { Search, X } from 'lucide-react';
import { cn, initials } from '../../utils/format';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[24px] font-extrabold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-line-strong bg-surface pl-9 pr-8 text-[13px] text-slate-800 shadow-xs transition placeholder:text-slate-400 hover:border-brand-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600" aria-label="Clear search">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

const AVATAR_TONES = ['bg-brand-100 text-brand-800', 'bg-accent-100 text-accent-700', 'bg-emerald-100 text-emerald-800', 'bg-violet-100 text-violet-800', 'bg-amber-100 text-amber-800', 'bg-rose-100 text-rose-800'];

export function Avatar({ name = '', src, size = 'md', className }) {
  const sizes = { xs: 'h-7 w-7 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-lg', xl: 'h-24 w-24 text-2xl' };
  const tone = AVATAR_TONES[(name.charCodeAt(0) + name.length) % AVATAR_TONES.length] || AVATAR_TONES[0];
  if (src) return <img src={src} alt={name} className={cn('shrink-0 rounded-full object-cover ring-2 ring-surface', sizes[size], className)} />;
  return <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-surface', sizes[size], tone, className)}>{initials(name) || '?'}</span>;
}

export function ProgressBar({ value = 0, tone, className, height = 'h-2' }) {
  const pct = Math.max(0, Math.min(100, value));
  const color = tone || (pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500');
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-slate-100', height, className)}>
      <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn('no-print -mb-px flex gap-1 overflow-x-auto', className)} role="tablist">
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn('inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-[13px] font-medium transition', active ? 'border-brand-600 font-semibold text-brand-700' : 'border-transparent text-slate-500 hover:border-brand-200 hover:text-slate-800')}
          >
            {t.icon && <t.icon className="h-4 w-4" />}
            {t.label}
            {t.count !== undefined && (
              <span className={cn('rounded-full px-1.5 py-px text-[11px] font-semibold', active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function InfoRow({ label, value, className }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 py-2.5', className)}>
      <dt className="text-[13px] text-slate-500">{label}</dt>
      <dd className="text-right text-[13px] font-medium text-slate-800">{value || '—'}</dd>
    </div>
  );
}

export function SectionTitle({ children, className }) {
  return <h4 className={cn('mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400', className)}>{children}</h4>;
}

export function Spinner({ className }) {
  return <span className={cn('inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-800', className)} />;
}
