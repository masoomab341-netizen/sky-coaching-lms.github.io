import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';

const VARIANTS = {
  primary: 'bg-gradient-to-br from-brand-500 to-brand-400 text-brand-950 hover:brightness-105 hover:shadow-lg active:brightness-95 shadow-md shadow-brand-500/30',
  secondary: 'bg-brand-900 text-brand-50 hover:bg-brand-800',
  outline: 'border border-line-strong bg-surface text-slate-700 hover:bg-brand-50/60 hover:border-brand-300 hover:text-brand-800 shadow-xs',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm shadow-rose-600/20',
  'danger-soft': 'bg-rose-50 text-rose-700 hover:bg-rose-100',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-600/20',
};

const SIZES = {
  xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  sm: 'h-8.5 px-3.5 text-[13px] gap-1.5 rounded-full',
  md: 'h-10 px-5 text-sm gap-2 rounded-full',
  lg: 'h-12 px-6 text-[15px] gap-2 rounded-full',
  icon: 'h-9 w-9 rounded-lg justify-center',
  'icon-sm': 'h-8 w-8 rounded-lg justify-center',
};

export default function Button({ variant = 'primary', size = 'md', icon: Icon, iconRight: IconRight, loading = false, className, children, type = 'button', disabled, ...props }) {
  const iconSize = size === 'xs' || size === 'sm' || size === 'icon-sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center whitespace-nowrap font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-55',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className={cn(iconSize, 'animate-spin')} /> : Icon && <Icon className={iconSize} />}
      {children}
      {IconRight && !loading && <IconRight className={iconSize} />}
    </button>
  );
}
