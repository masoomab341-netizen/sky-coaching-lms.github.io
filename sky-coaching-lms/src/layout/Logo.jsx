import { cn } from '../utils/format';

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('h-9 w-9 shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id="scc-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1ec2ad" />
          <stop offset="1" stopColor="#4fe0cb" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#scc-logo-bg)" />
      <path d="M17 41c0-5.6 4.5-9.6 10-9.6 1.9-5.6 6.8-8.7 12.3-8 5.6.8 8.9 5.4 8.9 10.4 3.8 1 5.8 3.9 5.8 6.9 0 3.8-2.9 6.3-6.6 6.3H23.2c-3.7 0-6.2-2.6-6.2-6z" fill="#071a18" fillOpacity="0.9" />
      <path d="M32 13.5l2.2 4.6 4.8.4-3.6 3.3.9 4.9-4.3-2.4-4.3 2.4.9-4.9-3.6-3.3 4.8-.4z" fill="#ffffff" />
    </svg>
  );
}

/** `dark` renders light text for the dark sidebar / login panel. */
export default function Logo({ collapsed = false, dark = false, name = 'Sky Coaching Center', tagline = 'Learning Management System' }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <LogoMark />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className={cn('truncate text-[15px] font-bold tracking-tight', dark ? 'text-white' : 'text-slate-900')}>{name}</p>
          <p className={cn('truncate text-[11px] font-medium', dark ? 'text-brand-300/80' : 'text-slate-400')}>{tagline}</p>
        </div>
      )}
    </div>
  );
}
