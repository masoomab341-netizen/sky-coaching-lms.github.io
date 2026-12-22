import { NavLink } from 'react-router-dom';
import { ChevronsLeft, ChevronsRight, LogOut, X } from 'lucide-react';
import { NAV_ITEMS } from './navigation';
import Logo from './Logo';
import { Avatar } from '../components/ui/misc';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { cn } from '../utils/format';

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile, onLogout }) {
  const { user } = useAuth();
  const { settings } = useData();

  return (
    <>
      {/* Mobile backdrop */}
      <div className={cn('no-print fixed inset-0 z-40 bg-brand-950/50 backdrop-blur-[2px] transition-opacity lg:hidden', mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0')} onClick={onCloseMobile} />

      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden bg-[linear-gradient(170deg,#071a18_0%,#0b2622_60%,#113631_100%)] text-white transition-all duration-200 dark:border-r dark:border-white/5',
          collapsed ? 'lg:w-[84px]' : 'lg:w-[268px]',
          'w-72',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* soft glow */}
        <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-[#164a40]/60 blur-3xl" />

        <div className={cn('relative flex h-[72px] items-center px-5', collapsed ? 'lg:justify-center lg:px-0' : 'justify-between')}>
          <div className={cn(collapsed && 'lg:hidden')}>
            <Logo dark name={settings.center.name} />
          </div>
          {collapsed && (
            <div className="hidden lg:block">
              <Logo collapsed />
            </div>
          )}
          <button type="button" onClick={onCloseMobile} className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="relative flex-1 space-y-1 overflow-y-auto px-3.5 py-4">
          {!collapsed && <p className="mb-3 px-3 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/35">Menu</p>}
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onCloseMobile}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all',
                  collapsed && 'lg:justify-center lg:px-0',
                  isActive
                    ? 'bg-gradient-to-r from-brand-500 to-brand-400 font-semibold text-brand-950 shadow-lg shadow-brand-500/20'
                    : 'text-white/60 hover:bg-white/[0.07] hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-brand-950' : 'text-white/45 group-hover:text-brand-300')} />
                  <span className={cn('truncate', collapsed && 'lg:hidden')}>{label}</span>
                  {isActive && !collapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-950" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="relative p-3.5">
          <button type="button" onClick={onToggleCollapse} className={cn('mb-2 hidden w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/45 hover:bg-white/[0.07] hover:text-white lg:flex', collapsed && 'justify-center px-0')}>
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && 'Collapse sidebar'}
          </button>
          <div className={cn('flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-2.5', collapsed && 'lg:justify-center lg:border-0 lg:bg-transparent lg:p-0')}>
            <Avatar name={user.name} src={user.avatar} size="sm" />
            <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
              <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-white/50">{user.role}</p>
            </div>
            <button type="button" onClick={onLogout} title="Logout" className={cn('rounded-lg p-2 text-white/50 transition hover:bg-rose-500/20 hover:text-rose-300', collapsed && 'lg:hidden')} aria-label="Logout">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          {collapsed && (
            <button type="button" onClick={onLogout} title="Logout" className="mt-2 hidden w-full justify-center rounded-lg p-2 text-white/50 hover:bg-rose-500/20 hover:text-rose-300 lg:flex" aria-label="Logout">
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
