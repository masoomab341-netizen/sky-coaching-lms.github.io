import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, CalendarDays, Eye, EyeOff, Lock, Mail, Wallet } from 'lucide-react';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';
import { Field, Input } from '../components/ui/FormField';
import Logo, { LogoMark } from '../layout/Logo';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';

const FEATURES = [
  { icon: CalendarDays, title: 'Clash-free timetable', text: 'Batches, rooms and instructors in one weekly view.' },
  { icon: Wallet, title: 'Fee tracking', text: 'Receipts, partial payments, upcoming & overdue dues.' },
  { icon: BarChart3, title: 'Live dashboard', text: 'Enrollment, income vs expenses and net income.' },
];

export default function Login() {
  const { login } = useAuth();
  const { settings } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { email: '', password: '' } });

  const onSubmit = async ({ email, password }) => {
    setError('');
    setLoading(true);
    await new Promise((r) => setTimeout(r, 450));
    const ok = login(email, password);
    setLoading(false);
    if (!ok) {
      setError('Incorrect email or password.');
      return;
    }
    toast.success(`Welcome back, ${settings.admin.name.split(' ')[0]}!`, 'You are signed in to Sky Coaching Center LMS.');
    navigate(location.state?.from || '/dashboard', { replace: true });
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_1fr] lg:p-4">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#071a18_0%,#0b2622_55%,#113631_100%)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-[#164a40]/50 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <LogoMark className="h-11 w-11" />
          <div>
            <p className="text-lg font-bold">{settings.center.name}</p>
            <p className="text-xs text-brand-300/80">{settings.center.tagline}</p>
          </div>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-[36px] font-extrabold leading-[1.15] tracking-tight">Run your coaching center from one <span className="bg-gradient-to-br from-brand-500 to-brand-400 bg-clip-text text-transparent">calm, organised workspace.</span></h1>
          <p className="mt-4 text-sm leading-relaxed text-[#d6f1ec]/80">Admissions, batches, fees, instructors and expenses — connected, so data entered once shows up everywhere.</p>
          <div className="mt-10 space-y-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-brand-400 backdrop-blur">
                  <f.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{f.title}</p>
                  <p className="text-[13px] text-[#d6f1ec]/60">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-[#ade5da]/50">© {new Date().getFullYear()} {settings.center.name} · {settings.center.address}</p>
      </div>

      {/* Form */}
      <div className="relative flex items-center justify-center px-6 py-12">
        <ThemeToggle className="absolute right-5 top-5 bg-surface shadow-[var(--shadow-card)]" />
        <div className="w-full max-w-sm rounded-[28px] bg-surface p-8 shadow-[var(--shadow-card)] sm:p-9 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="mb-8 lg:hidden">
            <Logo name={settings.center.name} />
          </div>
          <h2 className="text-[28px] font-extrabold tracking-tight text-slate-900">Sign in</h2>
          <p className="mt-1.5 text-sm text-slate-500">Welcome back! Please sign in to the admin panel.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
            <Field label="Email address" error={errors.email?.message}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input type="email" autoComplete="username" placeholder="admin@skycoaching.pk" className="h-11 pl-9" error={errors.email} {...register('email', { required: 'Email is required' })} />
              </div>
            </Field>
            <Field label="Password" error={errors.password?.message}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" className="h-11 pl-9 pr-10" error={errors.password} {...register('password', { required: 'Password is required' })} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600" aria-label={show ? 'Hide password' : 'Show password'}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2.5 text-[13px] font-medium text-rose-700">{error}</p>}
            <Button type="submit" size="lg" className="w-full justify-center" loading={loading} iconRight={ArrowRight}>
              Sign in
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
