import { useCallback, useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { Avatar } from '../ui/misc';
import { StatusBadge } from '../ui/Badge';
import { cn } from '../../utils/format';

/** Searchable student selector (name, registration no. or mobile). */
export default function StudentPicker({ students, value, onChange, feeSummaries, error }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close, open);
  const selected = students.find((s) => s.id === value);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return students.filter((s) => !t || [s.name, s.regNo, s.mobile, s.parentMobile].some((v) => v?.toLowerCase().includes(t))).slice(0, 40);
  }, [students, q]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className={cn('input flex h-auto min-h-[42px] items-center gap-3 py-1.5 pr-9 text-left', error && 'input-error')}>
        {selected ? (
          <>
            <Avatar name={selected.name} src={selected.photo?.dataUrl} size="xs" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-slate-800">{selected.name}</span>
              <span className="block truncate text-xs text-slate-500">
                {selected.regNo} · {selected.className}
              </span>
            </span>
          </>
        ) : (
          <span className="py-1 text-slate-400">Search and select a student…</span>
        )}
        <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </button>
      {open && (
        <div className="drop-in absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-[var(--shadow-pop)]">
          <div className="relative border-b border-slate-100 p-2">
            <Search className="pointer-events-none absolute left-4.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, reg. no. or mobile" className="h-9 w-full rounded-lg bg-slate-50 pl-8 pr-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {list.length === 0 && <p className="px-3 py-4 text-center text-[13px] text-slate-500">No student found</p>}
            {list.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onChange(s.id);
                  setOpen(false);
                  setQ('');
                }}
                className={cn('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50', s.id === value && 'bg-brand-50')}
              >
                <Avatar name={s.name} src={s.photo?.dataUrl} size="xs" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-slate-800">{s.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {s.regNo} · {s.className} · {s.mobile || s.parentMobile}
                  </span>
                </span>
                {feeSummaries?.[s.id] && <StatusBadge status={feeSummaries[s.id].status} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
