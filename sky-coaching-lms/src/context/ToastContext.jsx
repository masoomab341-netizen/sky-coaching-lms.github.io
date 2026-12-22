import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, ring: 'border-emerald-200', iconColor: 'text-emerald-600', bar: 'bg-emerald-500' },
  error: { icon: XCircle, ring: 'border-rose-200', iconColor: 'text-rose-600', bar: 'bg-rose-500' },
  warning: { icon: AlertTriangle, ring: 'border-amber-200', iconColor: 'text-amber-600', bar: 'bg-amber-500' },
  info: { icon: Info, ring: 'border-brand-200', iconColor: 'text-brand-600', bar: 'bg-brand-500' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (type, title, message) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((list) => [...list.slice(-3), { id, type, title, message }]);
      setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3800);
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({
      success: (title, message) => push('success', title, message),
      error: (title, message) => push('error', title, message),
      warning: (title, message) => push('warning', title, message),
      info: (title, message) => push('info', title, message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="no-print pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => {
          const s = STYLES[t.type];
          const Icon = s.icon;
          return (
            <div key={t.id} role="status" className={`toast-in pointer-events-auto relative overflow-hidden rounded-xl border ${s.ring} bg-surface p-3.5 pr-9 shadow-lg shadow-slate-900/5`}>
              <span className={`absolute inset-y-0 left-0 w-1 ${s.bar}`} />
              <div className="flex gap-3 pl-1">
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${s.iconColor}`} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                  {t.message && <p className="mt-0.5 text-[13px] leading-snug text-slate-500">{t.message}</p>}
                </div>
              </div>
              <button type="button" onClick={() => dismiss(t.id)} className="absolute right-2 top-2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
