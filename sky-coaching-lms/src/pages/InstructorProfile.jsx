import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Banknote, BellRing, BookOpen, CalendarDays, Clock, FileSignature, Mail, MapPin, Pencil, Phone, Printer, Trash2, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Badge, StatusBadge } from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import DataTable from '../components/ui/DataTable';
import EmptyState from '../components/ui/EmptyState';
import { Avatar, InfoRow } from '../components/ui/misc';
import WeeklyTimetable from '../components/batches/WeeklyTimetable';
import NotFound from './NotFound';
import { salaryText } from './Instructors';
import { diffDays, formatDate, monthLabel, WEEK_DAYS } from '../utils/date';
import { formatPKR } from '../utils/format';
import { batchDurationMinutes, batchTimeLabel } from '../utils/schedule';

export default function InstructorProfile() {
  const { id } = useParams();
  const { instructors, batches, expenses, batchInfo, settings, today, deleteInstructor, deleteExpense } = useData();
  const actions = useActions();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toVoid, setToVoid] = useState(null);

  const ins = instructors.find((i) => i.id === id);
  const myBatches = useMemo(() => batches.filter((b) => b.instructorId === id), [batches, id]);
  const salaries = useMemo(() => expenses.filter((e) => e.instructorId === id).sort((a, b) => b.date.localeCompare(a.date)), [expenses, id]);

  if (!ins) return <NotFound />;

  const daysLeft = ins.contractEnd ? diffDays(today, ins.contractEnd) : null;
  const weeklyMinutes = myBatches.reduce((s, b) => s + batchDurationMinutes(b) * b.days.length, 0);
  const students = myBatches.reduce((s, b) => s + (batchInfo[b.id]?.filled || 0), 0);
  const totalPaid = salaries.reduce((s, e) => s + Number(e.amount), 0);

  const salaryCols = [
    { key: 'salaryMonth', header: 'Month', render: (e) => <span className="font-medium">{e.salaryMonth ? monthLabel(e.salaryMonth) : '—'}</span> },
    { key: 'date', header: 'Paid on', render: (e) => formatDate(e.date) },
    { key: 'mode', header: 'Mode', render: (e) => <Badge tone="gray">{e.mode}</Badge> },
    { key: 'description', header: 'Details', hideOnMobile: true, render: (e) => <span className="block max-w-xs truncate text-xs text-slate-500">{e.description}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (e) => <span className="font-semibold text-slate-900">{formatPKR(e.amount)}</span> },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (e) => (
        <Button size="icon-sm" variant="ghost" className="no-print hover:bg-rose-50 hover:text-rose-600" title="Delete salary record" onClick={() => setToVoid(e)}>
          <Trash2 className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/instructors" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Back to instructors
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" icon={Printer} onClick={() => window.print()}>
            Print
          </Button>
          <Button variant="outline" icon={Trash2} className="hover:border-rose-300 hover:text-rose-600" onClick={() => setConfirmDelete(true)}>
            Delete
          </Button>
          <Button variant="outline" icon={Pencil} onClick={() => actions.openInstructorForm(ins)}>
            Edit
          </Button>
          <Button icon={Banknote} onClick={() => actions.openSalaryForm(ins)}>
            Record salary
          </Button>
        </div>
      </div>

      {daysLeft !== null && daysLeft <= 15 && ins.status !== 'Contract Ended' && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          <BellRing className="h-5 w-5 shrink-0 text-amber-600" />
          <p>
            <span className="font-semibold">Contract {daysLeft < 0 ? 'expired' : 'expiring soon'}:</span> {daysLeft < 0 ? `ended ${Math.abs(daysLeft)} day(s) ago` : `${daysLeft} day(s) left`} (ends {formatDate(ins.contractEnd)}). Renewal date: {formatDate(ins.contractRenewalDate)}.
          </p>
        </div>
      )}

      <Card className="p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={ins.name} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900">{ins.name}</h1>
                <StatusBadge status={ins.status} />
              </div>
              <p className="mt-1 text-[13px] text-slate-500">
                {ins.qualification || 'Qualification not provided'} · {ins.experience || '—'} experience
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {ins.subjects.map((s) => (
                  <Badge key={s} tone="sky">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:min-w-[460px]">
            {[
              ['Batches', myBatches.length],
              ['Students', students],
              ['Hours / week', (weeklyMinutes / 60).toFixed(1)],
              ['Salary paid', formatPKR(totalPaid, { compact: true })],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{k}</p>
                <p className="text-base font-semibold text-slate-900">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Contact & salary" icon={Phone} />
            <dl className="divide-y divide-slate-100 px-5 py-1">
              <InfoRow label="Phone" value={ins.phone} />
              <InfoRow label="Email" value={ins.email ? <a className="text-brand-700 hover:underline" href={`mailto:${ins.email}`}><Mail className="mr-1 inline h-3.5 w-3.5" />{ins.email}</a> : null} />
              <InfoRow label="Salary type" value={ins.salaryType} />
              <InfoRow label="Salary" value={salaryText(ins)} />
            </dl>
          </Card>
          <Card>
            <CardHeader title="Contract" icon={FileSignature} />
            <dl className="divide-y divide-slate-100 px-5 py-1">
              <InfoRow label="Contract period" value={`${formatDate(ins.contractStart)} – ${formatDate(ins.contractEnd)}`} />
              <InfoRow label="Sign date" value={formatDate(ins.contractSignDate)} />
              <InfoRow label="Renewal date" value={formatDate(ins.contractRenewalDate)} />
              <InfoRow label="Days remaining" value={daysLeft === null ? '—' : daysLeft < 0 ? <span className="text-rose-600">Expired</span> : <span className={daysLeft <= 15 ? 'text-amber-600' : ''}>{daysLeft} days</span>} />
            </dl>
          </Card>
        </div>

        <Card className="xl:col-span-2">
          <CardHeader title="Assigned batches" subtitle="Linked automatically from the timetable" icon={BookOpen} />
          <div className="p-5">
            {myBatches.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No batches assigned" message="Assign this instructor when creating or editing a batch." className="py-6" />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {myBatches.map((b) => (
                  <div key={b.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-slate-800">{b.code}</p>
                      <StatusBadge status={batchInfo[b.id]?.status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {b.className} · {b.subject} · {b.name}
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays className="h-3.5 w-3.5" /> {b.days.join(', ')}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Clock className="h-3.5 w-3.5" /> {batchTimeLabel(b)}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" /> {b.room || '—'} · <Users className="h-3.5 w-3.5" /> {batchInfo[b.id]?.filled}/{b.capacity}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Weekly teaching schedule" subtitle={`${myBatches.reduce((s, b) => s + b.days.length, 0)} classes per week across ${WEEK_DAYS.filter((d) => myBatches.some((b) => b.days.includes(d))).length} days`} icon={CalendarDays} />
        <div className="p-4">
          <WeeklyTimetable batches={myBatches} instructors={instructors} batchInfo={batchInfo} subjects={settings.subjects} />
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Salary payment log"
          subtitle="Every payment is also listed in Expenses (no double entry)"
          icon={Banknote}
          actions={
            <Button size="sm" icon={Banknote} className="no-print" onClick={() => actions.openSalaryForm(ins)}>
              Record salary
            </Button>
          }
        />
        <DataTable columns={salaryCols} rows={salaries} dense empty={<EmptyState icon={Banknote} title="No salary payments yet" message="Recorded salaries will appear here and in Expenses." />} />
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteInstructor(ins.id);
          toast.success('Instructor deleted', `${ins.name} was removed.`);
          navigate('/instructors');
        }}
        title="Delete instructor?"
        message={`${ins.name} will be removed and ${myBatches.length} batch(es) will become unassigned. Salary expenses already recorded are kept.`}
      />
      <ConfirmDialog
        open={Boolean(toVoid)}
        onClose={() => setToVoid(null)}
        onConfirm={() => {
          deleteExpense(toVoid.id);
          toast.success('Salary record deleted', 'It has also been removed from Expenses.');
        }}
        title="Delete salary record?"
        message={toVoid && `Delete the ${formatPKR(toVoid.amount)} salary payment for ${toVoid.salaryMonth ? monthLabel(toVoid.salaryMonth) : ''}? It will also be removed from Expenses.`}
      />
    </div>
  );
}
