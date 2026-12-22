import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/format';

function pageList(page, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const pages = new Set([1, count, page, page - 1, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

export default function Pagination({ controls }) {
  const { page, pageCount, setPage, perPage, setPerPage, total } = controls;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);
  return (
    <div className="no-print flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-[13px] text-slate-500 sm:flex-row">
      <div className="flex items-center gap-3">
        <span>
          Showing <span className="font-medium text-slate-700">{from}</span>–<span className="font-medium text-slate-700">{to}</span> of{' '}
          <span className="font-medium text-slate-700">{total}</span>
        </span>
        <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20" aria-label="Rows per page">
          {[5, 10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n} / page
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40" aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pageList(page, pageCount).map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="px-1">
              …
            </span>
          ) : (
            <button key={p} type="button" onClick={() => setPage(p)} className={cn('h-7 min-w-7 rounded-md px-2 text-xs font-medium', p === page ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100')}>
              {p}
            </button>
          ),
        )}
        <button type="button" disabled={page === pageCount} onClick={() => setPage(page + 1)} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40" aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
