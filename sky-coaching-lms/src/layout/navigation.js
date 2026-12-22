import { BarChart3, CalendarDays, GraduationCap, LayoutDashboard, Receipt, Settings, UserSquare2, Wallet } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: GraduationCap },
  { to: '/batches', label: 'Batches & Timetable', icon: CalendarDays },
  { to: '/fees', label: 'Fee Management', icon: Wallet },
  { to: '/instructors', label: 'Instructors', icon: UserSquare2 },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function pageMeta(pathname) {
  const item = NAV_ITEMS.find((n) => pathname.startsWith(n.to));
  const crumbs = [{ label: 'Home', to: '/dashboard' }];
  if (item) crumbs.push({ label: item.label, to: item.to });
  if (/^\/students\/.+/.test(pathname)) crumbs.push({ label: 'Student Profile' });
  if (/^\/instructors\/.+/.test(pathname)) crumbs.push({ label: 'Instructor Profile' });
  return { title: crumbs.at(-1)?.label || 'Dashboard', crumbs };
}
