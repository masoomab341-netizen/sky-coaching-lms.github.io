import { cn } from '../../utils/format';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  orange: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  blue: 'bg-brand-50 text-brand-700 ring-brand-600/15',
  sky: 'bg-accent-50 text-accent-700 ring-accent-600/15',
  gray: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
};

const DOTS = {
  green: 'bg-emerald-500', orange: 'bg-amber-500', red: 'bg-rose-500', blue: 'bg-brand-500', sky: 'bg-accent-500', gray: 'bg-slate-400', violet: 'bg-violet-500',
};

// One place that decides the colour of every status in the app
const STATUS_TONE = {
  Paid: 'green',
  Active: 'green',
  Open: 'green',
  'Partially Paid': 'orange',
  'Almost Full': 'orange',
  'On Leave': 'orange',
  Unpaid: 'sky',
  Inactive: 'gray',
  Closed: 'gray',
  Overdue: 'red',
  Full: 'red',
  Left: 'red',
  'Contract Ended': 'red',
  Expiring: 'orange',
};

export function Badge({ tone = 'gray', dot = false, className, children }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', DOTS[tone])} />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }) {
  return (
    <Badge tone={STATUS_TONE[status] || 'gray'} dot className={className}>
      {status}
    </Badge>
  );
}
