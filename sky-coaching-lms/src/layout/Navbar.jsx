import { useCallback, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, CalendarClock, ChevronDown, ChevronRight, FileWarning, GraduationCap, LogOut, Menu, Search, Settings, UserCircle2, UserSquare2, Users, Wallet, CheckCheck } from 'lucide-react';
import { pageMeta } from './navigation';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../hooks/useNotifications';
import { useClickOutside } from '../hooks/useClickOutside';
import { Avatar } from '../components/ui/misc';
import ThemeToggle from '../components/ui/ThemeToggle';
import { longToday } from '../utils/date';
import { cn } from '../utils/format';

const NOTIF_ICONS = {
  overdue: { icon: FileWarning, cls: 'bg-rose-50 text-rose-600' },
  upcoming: { icon: Wallet, cls: 'bg-amber-50 text-amber-600' },
  contract: { icon: CalendarClock, cls: 'bg-violet-50 text-violet-600' },
  batch: { icon: Users, cls: 'bg-accent-50 text-accent-600' },
};

function GlobalSearch() {
  const { students, instructors, batches } = useData();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close, open);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const r = [];
    students
      .filter((s) => [s.name, s.regNo, s.mobile, s.parentMobile, s.fatherName].some((v) => v?.toLowerCase().includes(term)))
      .slice(0, 6)
      .forEach((s) => r.push({ id: s.id, icon: GraduationCap, title: s.name, sub: `${s.regNo} · ${s.className}`, to: `/students/${s.id}` }));
    instructors
      .filter((i) => [i.name, i.phone, i.email, ...(i.subjects || [])].some((v) => v?.toLowerCase().includes(term)))
      .slice(0, 3)
      .forEach((i) => r.push({ id: i.id, icon: UserSquare2, title: i.name, sub: `Instructor · ${i.subjects.join(', ')}`, to: `/instructors/${i.id}` }));
    batches
      .filter((b) => [b.code, b.name, b.subject, b.className].some((v) => v?.toLowerCase().includes(term)))
      .slice(0, 3)
      .forEach((b) => r.push({ id: b.id, icon: CalendarDays, title: `${b.code} — ${b.name}`, sub: `Batch · ${b.className} ${b.subject}`, to: `/batches?search=${encodeURIComponent(b.code)}` }));
    return r;
  }, [q, students, instructors, batches]);

  const go = (to) => {
    navigate(to);
    setQ('');
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative hidden w-full max-w-xs md:block xl:max-w-sm">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === 'Enter' && results[0] && go(results[0].to)}
        placeholder="Search students, instructors, batches…"
        className="h-10 w-full rounded-full border border-transparent bg-canvas pl-10 pr-4 text-[13px] text-slate-800 transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand-500/15"
      />
      {open && q.trim().length >= 2 && (
        <div className="drop-in absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-xl border border-slate-200 bg-surface p-1.5 shadow-[var(--shadow-pop)]">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-center text-[13px] text-slate-500">No matches for “{q}”</p>
          ) : (
            results.map((r) => (
              <button key={r.id} type="button" onClick={() => go(r.to)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <r.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-slate-800">{r.title}</span>
                  <span className="block truncate text-xs text-slate-500">{r.sub}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function NotificationsMenu() {
  const { markNotificationsRead } = useData();
  const { list, unreadCount, isRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close, open);
  const navigate = useNavigate();

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="relative flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-brand-700 transition hover:bg-brand-100" aria-label="Notifications">
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white ring-2 ring-surface">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>
      {open && (
        <div className="drop-in absolute right-0 top-12 z-40 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-[var(--shadow-pop)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              <p className="text-xs text-slate-500">{unreadCount} unread</p>
            </div>
            {list.length > 0 && (
              <button type="button" onClick={() => markNotificationsRead(list.map((n) => n.id))} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[360px] overflow-y-auto p-1.5">
            {list.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-slate-500">You’re all caught up 🎉</p>}
            {list.map((n) => {
              const meta = NOTIF_ICONS[n.type];
              const read = isRead(n.id);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationsRead([n.id]);
                    setOpen(false);
                    navigate(n.link);
                  }}
                  className={cn('flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-slate-50', !read && 'bg-brand-50/40')}
                >
                  <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', meta.cls)}>
                    <meta.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-slate-800">{n.title}</span>
                    <span className="block text-xs text-slate-500">{n.message}</span>
                  </span>
                  {!read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
                </button>
              );
            })}
          </div>
          <Link to="/settings?tab=notifications" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-4 py-2.5 text-center text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800">
            Notification preferences
          </Link>
        </div>
      )}
    </div>
  );
}

function ProfileMenu({ onLogout }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close, open);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full bg-canvas p-1 pr-3 transition hover:bg-brand-100">
        <Avatar name={user.name} src={user.avatar} size="sm" />
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[13px] font-semibold text-slate-800">{user.name}</span>
          <span className="block text-[11px] text-slate-500">{user.role}</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
      </button>
      {open && (
        <div className="drop-in absolute right-0 top-12 z-40 w-56 overflow-hidden rounded-xl border border-slate-200 bg-surface p-1.5 shadow-[var(--shadow-pop)]">
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="truncate text-[13px] font-semibold text-slate-800">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link to="/settings?tab=profile" onClick={close} className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50">
            <UserCircle2 className="h-4 w-4 text-slate-400" /> My profile
          </Link>
          <Link to="/settings" onClick={close} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50">
            <Settings className="h-4 w-4 text-slate-400" /> Settings
          </Link>
          <button type="button" onClick={onLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-rose-600 hover:bg-rose-50">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar({ onOpenMobile, onLogout }) {
  const { pathname } = useLocation();
  const { title, crumbs } = pageMeta(pathname);
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="flex h-[72px] items-center gap-3 px-4 sm:px-7">
        <button type="button" onClick={onOpenMobile} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-[150px] flex-1">
          <p className="truncate text-[17px] font-bold tracking-tight text-slate-900">{title}</p>
          <nav className="hidden items-center gap-1 text-xs text-slate-400 sm:flex" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={c.label} className="flex items-center gap-1 whitespace-nowrap">
                {i > 0 && <ChevronRight className="h-3 w-3" />}
                {c.to && i < crumbs.length - 1 ? (
                  <Link to={c.to} className="hover:text-slate-700">
                    {c.label}
                  </Link>
                ) : (
                  <span className="font-medium text-brand-600">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        </div>
        <GlobalSearch />
        <div className="hidden items-center gap-2 rounded-full bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-800 2xl:flex">
          <CalendarDays className="h-4 w-4 text-brand-500" />
          {longToday()}
        </div>
        <ThemeToggle />
        <NotificationsMenu />
        <ProfileMenu onLogout={onLogout} />
      </div>
    </header>
  );
}
