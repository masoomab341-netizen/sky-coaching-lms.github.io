import { CalendarRange } from 'lucide-react';
import { addMonths, endOfMonth, startOfMonth, todayISO } from '../../utils/date';
import { cn } from '../../utils/format';

export const RANGE_PRESETS = [
  { value: 'this', label: 'This Month' },
  { value: 'last', label: 'Last Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom' },
];

/** Converts a preset + custom dates into { from, to }. */
export function resolveRange(preset, custom = {}) {
  const today = todayISO();
  if (preset === 'last') {
    const lastMonth = addMonths(startOfMonth(today), -1);
    return { from: lastMonth, to: endOfMonth(lastMonth) };
  }
  if (preset === 'year') return { from: `${today.slice(0, 4)}-01-01`, to: `${today.slice(0, 4)}-12-31` };
  if (preset === 'all') return { from: '', to: '' };
  if (preset === 'custom') return { from: custom.from || '', to: custom.to || '' };
  return { from: startOfMonth(today), to: endOfMonth(today) };
}

export default function DateRangeFilter({ preset, onPresetChange, custom, onCustomChange, presets = RANGE_PRESETS }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-xl border border-line-strong bg-surface p-1 shadow-xs">
        {presets.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => onPresetChange(p.value)}
            className={cn('rounded-lg px-3 py-1.5 text-[13px] font-semibold transition', preset === p.value ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700')}
          >
            {p.label}
          </button>
        ))}
      </div>
      {preset === 'custom' && (
        <div className="drop-in flex items-center gap-1.5 rounded-lg border border-slate-300 bg-surface px-2 py-1 shadow-xs">
          <CalendarRange className="h-4 w-4 text-slate-400" />
          <input type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => onCustomChange({ ...custom, from: e.target.value })} className="bg-transparent text-[13px] text-slate-700 focus:outline-none" aria-label="From date" />
          <span className="text-slate-400">→</span>
          <input type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => onCustomChange({ ...custom, to: e.target.value })} className="bg-transparent text-[13px] text-slate-700 focus:outline-none" aria-label="To date" />
        </div>
      )}
    </div>
  );
}
