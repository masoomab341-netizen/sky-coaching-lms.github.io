import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '../../utils/format';

/** Dropdown multi-select with checkboxes and removable chips. */
export default function MultiSelect({ value = [], onChange, options = [], placeholder = 'Select…', error, disabled }) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const ref = useRef(null);
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!open && ref.current) {
            // open upwards when the scroll area (e.g. a modal body) has little room below
            const box = ref.current.getBoundingClientRect();
            const scroller = ref.current.closest('.overflow-y-auto');
            const bottom = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight;
            const top = scroller ? scroller.getBoundingClientRect().top : 0;
            setDropUp(bottom - box.bottom < 250 && box.top - top > bottom - box.bottom);
          }
          setOpen((o) => !o);
        }}
        className={cn('input flex min-h-[38px] flex-wrap items-center gap-1.5 py-1.5 pr-9 text-left', error && 'input-error', open && 'border-brand-500 ring-4 ring-brand-500/10')}
      >
        {value.length === 0 && <span className="py-0.5 text-slate-400">{placeholder}</span>}
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800">
            {opts.find((o) => o.value === v)?.label || v}
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                toggle(v);
              }}
              className="rounded text-brand-500 hover:text-brand-900"
            >
              <X className="h-3 w-3" />
            </span>
          </span>
        ))}
        <ChevronDown className={cn('absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className={cn('drop-in absolute z-30 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-surface p-1 shadow-[var(--shadow-pop)]', dropUp ? 'bottom-full mb-1.5' : 'mt-1.5')}>
          {opts.length === 0 && <p className="px-3 py-2 text-[13px] text-slate-400">No options</p>}
          {opts.map((o) => {
            const selected = value.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                disabled={o.disabled}
                onClick={() => toggle(o.value)}
                className={cn('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition hover:bg-slate-50 disabled:opacity-50', selected && 'text-brand-900')}
              >
                <span className={cn('flex h-4 w-4 items-center justify-center rounded border', selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300')}>
                  {selected && <Check className="h-3 w-3" />}
                </span>
                <span className="flex-1">{o.label}</span>
                {o.meta && <span className="text-xs text-slate-400">{o.meta}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Row of toggle chips — used for week days. */
export function ChipGroup({ value = [], onChange, options, error }) {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className={cn('flex flex-wrap gap-1.5 rounded-lg', error && 'ring-2 ring-rose-300 ring-offset-2')}>
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o;
        const on = value.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => toggle(opt.value)}
            className={cn('h-8 min-w-12 rounded-lg border px-3 text-[13px] font-medium transition', on ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-surface text-slate-600 hover:border-brand-300 hover:bg-brand-50')}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
