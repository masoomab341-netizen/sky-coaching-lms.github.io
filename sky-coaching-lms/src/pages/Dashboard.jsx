import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlarmClock, ArrowRight, Banknote, CalendarClock, CalendarDays, CalendarPlus, Clock, FileWarning, GraduationCap, Hourglass, MapPin,
  PiggyBank, Receipt, TrendingDown, TrendingUp, UserPlus, Users, Wallet,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import StatCard from '../components/ui/StatCard';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { FilterSelect } from '../components/ui/FormField';
import EmptyState from '../components/ui/EmptyState';
import DateRangeFilter, { resolveRange } from '../components/ui/DateRangeFilter';
import { Avatar, ProgressBar } from '../components/ui/misc';
import { DonutChart, EnrollmentChart, IncomeExpenseChart, CHART_COLORS } from '../components/charts/Charts';
import { diffDays, formatDate, formatTime, timeToMinutes, todayDayCode } from '../utils/date';
import { cn, formatPKR } from '../utils/format';
import { enrollmentSeries, incomeExpenseSeries, inRange, sumBy } from '../utils/metrics';
import { batchTimeLabel } from '../utils/schedule';

const QUICK_TONES = ['bg-brand-100 text-brand-700', 'bg-accent-100 text-accent-600', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-sky-100 text-sky-700'];

export default function Dashboard() {
  const { students, batches, instructors, payments, expenses, settings, feeSummaries, batchInfo, today } = useData();
  const actions = useActions();
  const navigate = useNavigate();
  const [preset, setPreset] = useState('this');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [classFilter, setClassFilter] = useState('');
  const range = resolveRange(preset, custom);

  const scopedStudents = useMemo(() => students.filter((s) => !classFilter || s.className === classFilter), [students, classFilter]);
  const scopedIds = useMemo(() => new Set(scopedStudents.map((s) => s.id)), [scopedStudents]);
  const scopedPayments = useMemo(() => payments.filter((p) => scopedIds.has(p.studentId)), [payments, scopedIds]);

  const stats = useMemo(() => {
    const active = scopedStudents.filter((s) => s.status === 'Active');
    const admissions = inRange(scopedStudents, 'admissionDate', range);
    const collected = sumBy(inRange(scopedPayments, 'date', range), (p) => p.amountPaid);
    const pending = sumBy(active, (s) => feeSummaries[s.id]?.pendingAmount);
    const overdue = sumBy(scopedStudents, (s) => feeSummaries[s.id]?.overdueAmount);
    const overdueCount = scopedStudents.filter((s) => feeSummaries[s.id]?.overdueAmount > 0).length;
    const spent = sumBy(inRange(expenses, 'date', range), (e) => e.amount);
    return { active: active.length, admissions: admissions.length, collected, pending, overdue, overdueCount, spent, net: collected - spent };
  }, [scopedStudents, scopedPayments, expenses, feeSummaries, range]);

  const incomeSeries = useMemo(() => incomeExpenseSeries(scopedPayments, expenses, 6), [scopedPayments, expenses]);
  const enrollSeries = useMemo(() => enrollmentSeries(scopedStudents, 6), [scopedStudents]);

  const classBreakdown = useMemo(
    () => settings.classes.map((c) => ({ name: c, value: students.filter((s) => s.status === 'Active' && s.className === c).length })).filter((c) => c.value > 0),
    [students, settings.classes],
  );

  const upcoming = useMemo(
    () =>
      scopedStudents
        .filter((s) => s.status === 'Active' && !feeSummaries[s.id]?.overdueAmount)
        .map((s) => ({ student: s, row: feeSummaries[s.id]?.ledger.find((r) => r.balance > 0 && r.dueDate >= today) }))
        .filter((x) => x.row && x.row.daysUntilDue <= (settings.reminderDays ?? 5))
        .sort((a, b) => a.row.dueDate.localeCompare(b.row.dueDate)),
    [scopedStudents, feeSummaries, today, settings.reminderDays],
  );

  const overdueList = useMemo(
    () => scopedStudents.filter((s) => feeSummaries[s.id]?.overdueAmount > 0).sort((a, b) => feeSummaries[b.id].maxDaysOverdue - feeSummaries[a.id].maxDaysOverdue),
    [scopedStudents, feeSummaries],
  );

  const todayCode = todayDayCode();
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const todays = batches.filter((b) => b.days.includes(todayCode) && (!classFilter || b.className === classFilter)).sort((a, b) => a.startTime.localeCompare(b.startTime));

  const contractAlerts = instructors
    .filter((i) => i.status !== 'Contract Ended' && i.contractEnd)
    .map((i) => ({ ...i, daysLeft: diffDays(today, i.contractEnd) }))
    .filter((i) => i.daysLeft <= 15)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const occupancy = batches
    .filter((b) => !classFilter || b.className === classFilter)
    .map((b) => ({ ...b, info: batchInfo[b.id] }))
    .sort((a, b) => b.info.ratio - a.info.ratio);

  const feeTotal = stats.collected + stats.pending + stats.overdue;
  const collectedPct = feeTotal ? Math.round((stats.collected / feeTotal) * 100) : 0;
  const insName = (id) => instructors.find((i) => i.id === id)?.name || 'Unassigned';
  const rangeLabel = preset === 'this' ? 'this month' : preset === 'last' ? 'last month' : preset === 'year' ? 'this year' : 'selected range';

  const quick = [
    { label: 'New Admission', icon: UserPlus, onClick: () => actions.openStudentForm() },
    { label: 'Collect Fee', icon: Wallet, onClick: () => actions.openFeeForm() },
    { label: 'Add Expense', icon: Receipt, onClick: () => actions.openExpenseForm() },
    { label: 'Create Batch', icon: CalendarPlus, onClick: () => actions.openBatchForm() },
    { label: 'View Timetable', icon: CalendarDays, onClick: () => navigate('/batches?tab=timetable') },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative flex flex-col gap-5 overflow-hidden rounded-[24px] bg-[linear-gradient(160deg,#071a18_0%,#0b2622_55%,#113631_100%)] p-6 text-white shadow-lg shadow-brand-950/20 dark:ring-1 dark:ring-white/10 sm:p-7 xl:flex-row xl:items-end xl:justify-between">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[#164a40]/50 blur-3xl" />
        <div className="relative">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand-300/80">Admin dashboard</p>
          <h1 className="bg-gradient-to-br from-brand-500 to-brand-400 bg-clip-text text-[32px] font-extrabold tracking-tight text-transparent">Hi!</h1>
          <p className="mt-1 text-sm text-white/75">Here’s what’s happening at {settings.center.name} today.</p>
        </div>
        <div className="relative flex flex-wrap items-center gap-2">
          <DateRangeFilter preset={preset} onPresetChange={setPreset} custom={custom} onCustomChange={setCustom} />
          <FilterSelect value={classFilter} onChange={setClassFilter} options={settings.classes} placeholder="All classes" className="w-36" label="Class filter" />
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {quick.map((q, i) => (
          <button key={q.label} type="button" onClick={q.onClick} className="card group flex items-center gap-3 px-4 py-3.5 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
            <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl transition group-hover:scale-105', QUICK_TONES[i % QUICK_TONES.length])}>
              <q.icon className="h-4.5 w-4.5" />
            </span>
            <span className="text-[13px] font-semibold text-slate-800">{q.label}</span>
          </button>
        ))}
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Active Students" value={stats.active} icon={GraduationCap} accent="navy" hint={classBreakdown.map((c) => `${c.name}: ${c.value}`).slice(0, 3).join(' · ') || 'No active students'} onClick={() => navigate('/students?status=Active')} />
        <StatCard label="New Admissions" value={stats.admissions} icon={UserPlus} accent="sky" hint={`Admitted ${rangeLabel}`} onClick={() => navigate('/reports?report=admissions')} />
        <StatCard label="Fee Collection" value={formatPKR(stats.collected)} icon={Banknote} accent="green" hint={`Received ${rangeLabel}`} onClick={() => navigate('/fees')} />
        <StatCard label="Pending Fees" value={formatPKR(stats.pending)} icon={Hourglass} accent="orange" hint="Due now or within reminder window" onClick={() => navigate('/fees?tab=upcoming')} />
        <StatCard label="Overdue Fees" value={formatPKR(stats.overdue)} icon={FileWarning} accent="red" hint={`${stats.overdueCount} student(s) past due date`} onClick={() => navigate('/fees?tab=overdue')} />
        <StatCard label="Total Expenses" value={formatPKR(stats.spent)} icon={Receipt} accent="violet" hint={`Spent ${rangeLabel}`} onClick={() => navigate('/expenses')} />
        <StatCard
          label="Net Income"
          value={formatPKR(stats.net)}
          icon={stats.net >= 0 ? TrendingUp : TrendingDown}
          accent={stats.net >= 0 ? 'green' : 'red'}
          hint="Fee collected − expenses"
          trend={{ positive: stats.net >= 0, label: stats.net >= 0 ? 'Profit' : 'Loss' }}
          className="sm:col-span-2 xl:col-span-2"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Monthly Income vs Expenses" subtitle="Fee collected compared with expenses — last 6 months" icon={PiggyBank} actions={<Link to="/reports?report=incomeExpense" className="text-xs font-medium text-brand-700 hover:underline">Full report</Link>} />
          <div className="p-4 pt-5">
            <IncomeExpenseChart data={incomeSeries} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Fee Collection Overview" subtitle={`Collected ${rangeLabel} vs outstanding`} icon={Wallet} />
          <div className="p-5">
            <DonutChart
              data={[
                { name: 'Collected', value: stats.collected, color: CHART_COLORS.green },
                { name: 'Pending', value: stats.pending, color: CHART_COLORS.orange },
                { name: 'Overdue', value: stats.overdue, color: CHART_COLORS.red },
              ]}
              centerLabel="Collected"
              centerValue={`${collectedPct}%`}
              height={190}
            />
            <ProgressBar value={collectedPct} tone="bg-emerald-500" className="mt-4" />
            <div className="mt-4 space-y-2 text-[13px]">
              {[
                ['Collected', stats.collected, 'bg-emerald-500'],
                ['Pending', stats.pending, 'bg-amber-500'],
                ['Overdue', stats.overdue, 'bg-rose-500'],
              ].map(([label, v, dot]) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className={`h-2 w-2 rounded-full ${dot}`} /> {label}
                  </span>
                  <span className="font-semibold text-slate-900">{formatPKR(v)}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Student Enrollment" subtitle="Active students and new admissions per month" icon={Users} />
          <div className="p-4 pt-5">
            <EnrollmentChart data={enrollSeries} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Today’s Timetable" subtitle={new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'short' })} icon={Clock} actions={<Link to="/batches?tab=timetable" className="text-xs font-medium text-brand-700 hover:underline">Full week</Link>} />
          <div className="max-h-[340px] space-y-2 overflow-y-auto p-4">
            {todays.length === 0 && <EmptyState icon={CalendarDays} title="No classes today" message="Enjoy the break! Nothing is scheduled for today." className="py-8" />}
            {todays.map((b) => {
              const live = nowMin >= timeToMinutes(b.startTime) && nowMin < timeToMinutes(b.endTime);
              const done = nowMin >= timeToMinutes(b.endTime);
              return (
                <div key={b.id} className={`flex gap-3 rounded-xl border p-3 ${live ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-100'}`}>
                  <div className="w-16 shrink-0 text-xs">
                    <p className="font-semibold text-slate-800">{formatTime(b.startTime)}</p>
                    <p className="text-slate-400">{formatTime(b.endTime)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[13px] font-semibold text-slate-800">
                        {b.subject} · {b.className}
                      </p>
                      {live ? <Badge tone="green" dot>Live</Badge> : done ? <Badge tone="gray">Done</Badge> : <Badge tone="blue">Upcoming</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {b.code} · {insName(b.instructorId)}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                      <MapPin className="h-3 w-3" /> {b.room || '—'} · {batchInfo[b.id]?.filled} students
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Dues */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Upcoming Fee Dues" subtitle={`Due in the next ${settings.reminderDays ?? 5} days`} icon={AlarmClock} actions={<Link to="/fees?tab=upcoming" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>} />
          <div className="divide-y divide-slate-100">
            {upcoming.length === 0 && <EmptyState icon={AlarmClock} title="No upcoming dues" message="No fee is due in the next few days." className="py-8" />}
            {upcoming.slice(0, 6).map(({ student, row }) => (
              <div key={student.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={student.name} src={student.photo?.dataUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link to={`/students/${student.id}`} className="block truncate text-[13px] font-semibold text-slate-800 hover:text-brand-800">
                    {student.name}
                  </Link>
                  <p className="truncate text-xs text-slate-500">
                    {student.className} · {row.label} · {formatDate(row.dueDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-semibold text-slate-900">{formatPKR(row.balance)}</p>
                  <p className="text-xs text-amber-600">{row.daysUntilDue === 0 ? 'Due today' : `In ${row.daysUntilDue} day(s)`}</p>
                </div>
                <Button size="xs" variant="secondary" onClick={() => actions.openFeeForm({ studentId: student.id, period: row.key })}>
                  Collect
                </Button>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Overdue Fees" subtitle="Students who missed their due date" icon={FileWarning} actions={<Link to="/fees?tab=overdue" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>} />
          <div className="divide-y divide-slate-100">
            {overdueList.length === 0 && <EmptyState icon={FileWarning} title="No overdue fees" message="Great — every student is up to date." className="py-8" />}
            {overdueList.slice(0, 6).map((s) => {
              const f = feeSummaries[s.id];
              return (
                <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={s.name} src={s.photo?.dataUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/students/${s.id}`} className="block truncate text-[13px] font-semibold text-slate-800 hover:text-brand-800">
                      {s.name}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      {s.className} · {f.overdueMonths} month(s) · Parent {s.parentMobile}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-rose-600">{formatPKR(f.overdueAmount)}</p>
                    <p className="text-xs text-rose-500">{f.maxDaysOverdue} day(s) late</p>
                  </div>
                  <Button size="xs" variant="danger-soft" onClick={() => actions.openFeeForm({ studentId: s.id })}>
                    Collect
                  </Button>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Occupancy & contracts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Batch Occupancy" subtitle="Where to push new admissions" icon={Users} actions={<Link to="/batches" className="text-xs font-medium text-brand-700 hover:underline">Manage batches</Link>} />
          <div className="grid gap-x-8 gap-y-4 p-5 sm:grid-cols-2">
            {occupancy.length === 0 && <p className="text-[13px] text-slate-500">No batches yet.</p>}
            {occupancy.map((b) => (
              <div key={b.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-slate-800">{b.code}</p>
                    <p className="truncate text-xs text-slate-500">
                      {b.className} · {b.subject} · {batchTimeLabel(b)}
                    </p>
                  </div>
                  <StatusBadge status={b.info.status} />
                </div>
                <ProgressBar value={b.info.ratio * 100} />
                <p className="mt-1 text-xs text-slate-500">
                  {b.info.filled}/{b.info.capacity} filled · <span className="font-medium text-slate-700">{b.info.available} available</span>
                </p>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Instructor Contract Alerts" subtitle="Expiring within 15 days" icon={CalendarClock} />
          <div className="divide-y divide-slate-100">
            {contractAlerts.length === 0 && <EmptyState icon={CalendarClock} title="No contract alerts" message="No instructor contract expires in the next 15 days." className="py-8" />}
            {contractAlerts.map((i) => (
              <Link key={i.id} to={`/instructors/${i.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                <Avatar name={i.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-slate-800">{i.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {i.subjects.join(', ')} · ends {formatDate(i.contractEnd)}
                  </p>
                </div>
                <Badge tone={i.daysLeft < 0 ? 'red' : 'orange'} dot>
                  {i.daysLeft < 0 ? 'Expired' : `${i.daysLeft} days left`}
                </Badge>
              </Link>
            ))}
            {contractAlerts.length > 0 && (
              <div className="px-5 py-3">
                <Link to="/instructors" className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                  Review contracts <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
