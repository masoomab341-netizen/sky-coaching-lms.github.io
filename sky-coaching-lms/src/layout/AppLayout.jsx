import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ActionsProvider } from '../context/ActionsContext';
import { cn } from '../utils/format';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sky-lms-sidebar') === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    localStorage.setItem('sky-lms-sidebar', collapsed ? 'collapsed' : 'expanded');
  }, [collapsed]);

  // Scroll to top on page change
  useEffect(() => {
    window.scrollTo({ top: 0 });
    setMobileOpen(false);
  }, [pathname]);

  const doLogout = () => {
    logout();
    toast.info('Signed out', 'You have been logged out of the demo.');
    navigate('/login');
  };

  return (
    <ActionsProvider>
      <div className="min-h-screen">
        <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} onLogout={() => setConfirmLogout(true)} />
        <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-[84px]' : 'lg:pl-[268px]')}>
          <Navbar onOpenMobile={() => setMobileOpen(true)} onLogout={() => setConfirmLogout(true)} />
          <main className="print-full mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-7 lg:py-8">
            <div key={pathname} className="fade-in">
              <Outlet />
            </div>
          </main>
          <footer className="no-print px-6 py-4 text-center text-xs text-slate-400">Sky Coaching Center LMS · Frontend demo — data is stored in this browser only</footer>
        </div>
      </div>
      <ConfirmDialog open={confirmLogout} onClose={() => setConfirmLogout(false)} onConfirm={doLogout} title="Log out?" message="You will need to sign in again to access the dashboard." confirmLabel="Log out" tone="warning" />
    </ActionsProvider>
  );
}
