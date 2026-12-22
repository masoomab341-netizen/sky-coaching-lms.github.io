import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarDays, Clock, History, MapPin, Pencil, Phone, Printer, ReceiptText, Trash2, User, Wallet } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Badge, StatusBadge } from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import DataTable from '../components/ui/DataTable';
import EmptyState from '../components/ui/EmptyState';
import { Avatar, InfoRow, Tabs } from '../components/ui/misc';
import NotFound from './NotFound';
import { diffDays, formatDate, formatDateTime, monthLabel } from '../utils/date';
import { formatPKR } from '../utils/format';
import { discountAmount, MONTHLY_FEE, netMonthlyFee } from '../utils/fees';
import { batchTimeLabel, findStudentClashes } from '../utils/schedule';

export default function StudentProfile() {
  const { id } = useParams();
  const { students, batches, instructors, payments, feeSummaries, activity, deleteStudent } = useData();
  const actions = useActions();
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState('ledger');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const student = students.find((s) => s.id === id);
  const history = useMemo(() => payments.filter((p) => p.studentId === id).sort((a, b) => b.date.localeCompare(a.date) || b.receiptNo.localeCompare(a.receiptNo)), [payments, id]);
  const log = useMemo(() => activity.filter((a) => a.entityId === id), [activity, id]);

  if (!student) return <NotFound />;

  const fee = feeSummaries[student.id];
  const myBatches = batches.filter((b) => student.batchIds?.includes(b.id));
  const clashes = findStudentClashes(student.batchIds || [], batches);
  const insName = (iid) => instructors.find((i) => i.id === iid)?.name || 'Unassigned';
  const totalPaid = history.reduce((s, p) => s + Number(p.amountPaid), 0);
  const age = student.dob ? Math.floor(diffDays(student.dob, new Date().toISOString().slice(0, 10)) / 365.25) : null;

  const ledgerCols = [
    { key: 'label', header: 'Month', render: (r) => <span className="font-medium text-slate-800">{r.label}</span> },
    { key: 'dueDate', header: 'Due date', render: (r) => formatDate(r.dueDate) },
    { key: 'due', header: 'Amount due', align: 'right', render: (r) => formatPKR(r.due) },
    { key: 'paid', header: 'Paid', align: 'right', render: (r) => <span className="text-emerald-700">{formatPKR(r.paid)}</span> },
    { key: 'balance', header: 'Balance', align: 'right', render: (r) => <span className={r.balance ? 'font-semibold text-rose-600' : 'text-slate-400'}>{formatPKR(r.balance)}</span> },
    { key: 'status', header: 'Status', render: (r) => <div className="flex items-center gap-1.5"><StatusBadge status={r.status} />{r.status === 'Overdue' && <span className="text-xs text-rose-500">{r.daysOverdue}d</span>}</div> },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (r) => r.balance > 0 && student.status === 'Active' && (
        <Button size="xs" variant="secondary" className="no-print" onClick={() => actions.openFeeForm({ studentId: student.id, period: r.key })}>
          Collect
        </Button>
      ),
    },
  ];

  const paymentCols = [
    { key: 'receiptNo', header: 'Receipt', render: (p) => <span className="font-mono text-xs font-medium">{p.receiptNo}</span> },
    { key: 'date', header: 'Date', render: (p) => formatDate(p.date) },
    { key: 'type', header: 'For', render: (p) => (p.type === MONTHLY_FEE ? monthLabel(p.period) : <Badge tone="violet">{p.type}</Badge>) },
    { key: 'mode', header: 'Mode', render: (p) => p.mode },
    { key: 'amountPaid', header: 'Amount', align: 'right', render: (p) => <span className="font-semibold text-slate-800">{formatPKR(p.amountPaid)}</span> },
    { key: 'remarks', header: 'Remarks', hideOnMobile: true, render: (p) => <span className="text-xs text-slate-500">{p.remarks || '—'}</span> },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (p) => (
        <Button size="xs" variant="ghost" icon={ReceiptText} className="no-print" onClick={() => actions.openReceipt(p)}>
          Receipt
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/students" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Back to students
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" icon={Printer} onClick={() => window.print()}>
            Print profile
          </Button>
          <Button variant="outline" icon={Trash2} className="hover:border-rose-300 hover:text-rose-600" onClick={() => setConfirmDelete(true)}>
            Delete
          </Button>
          <Button variant="outline" icon={Pencil} onClick={() => actions.openStudentForm(student)}>
            Edit profile
          </Button>
          {student.status === 'Active' && (
            <Button icon={Wallet} onClick={() => actions.openFeeForm({ studentId: student.id })}>
              Collect fee
            </Button>
          )}
        </div>
      </div>

      {/* Header card */}
      <Card className="overflow-hidden">
        <div className="h-20 bg-[linear-gradient(110deg,#0b2622_0%,#164a40_55%,#1ec2ad_100%)]" />
        <div className="flex flex-col gap-5 px-6 pb-6 md:flex-row md:items-end md:justify-between">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end">
            <Avatar name={student.name} src={student.photo?.dataUrl} size="xl" className="ring-4" />
            <div className="pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900">{student.name}</h1>
                <StatusBadge status={student.status} />
                <StatusBadge status={fee.status} />
              </div>
              <p className="mt-1 text-[13px] text-slate-500">
                <span className="font-mono font-medium text-slate-700">{student.regNo}</span> · {student.className} · Admitted {formatDate(student.admissionDate)}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 md:min-w-[420px]">
            <div className="rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Monthly fee</p>
              <p className="text-base font-semibold text-slate-900">{formatPKR(netMonthlyFee(student))}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-3 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-600">Total paid</p>
              <p className="text-base font-semibold text-emerald-700">{formatPKR(totalPaid)}</p>
            </div>
            <div className={`rounded-xl px-3 py-2.5 ${fee.balance ? 'bg-rose-50' : 'bg-slate-50'}`}>
              <p className={`text-[11px] font-medium uppercase tracking-wider ${fee.balance ? 'text-rose-500' : 'text-slate-400'}`}>Balance</p>
              <p className={`text-base font-semibold ${fee.balance ? 'text-rose-600' : 'text-slate-900'}`}>{formatPKR(fee.balance + fee.admissionFeeBalance)}</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Personal information" icon={User} />
            <dl className="divide-y divide-slate-100 px-5 py-1">
              <InfoRow label="Father name" value={student.fatherName} />
              <InfoRow label="Gender" value={student.gender} />
              <InfoRow label="Date of birth" value={student.dob ? `${formatDate(student.dob)}${age ? ` (${age} yrs)` : ''}` : null} />
              <InfoRow label="Address" value={student.address} />
            </dl>
          </Card>
          <Card>
            <CardHeader title="Contact" icon={Phone} />
            <dl className="divide-y divide-slate-100 px-5 py-1">
              <InfoRow label="Student mobile" value={student.mobile} />
              <InfoRow label="WhatsApp" value={student.whatsapp} />
              <InfoRow label="Parent / guardian" value={student.parentMobile} />
            </dl>
          </Card>
          <Card>
            <CardHeader title="Admission & fee details" icon={Wallet} />
            <dl className="divide-y divide-slate-100 px-5 py-1">
              <InfoRow label="Admission date" value={formatDate(student.admissionDate)} />
              <InfoRow label="Gross monthly fee" value={formatPKR(student.monthlyFee)} />
              <InfoRow label="Discount" value={student.discountType === 'none' ? 'None' : `${student.discountType === 'percent' ? `${student.discountValue}%` : formatPKR(student.discountValue)} (−${formatPKR(discountAmount(student))})`} />
              {student.discountReason && <InfoRow label="Discount reason" value={student.discountReason} />}
              <InfoRow label="Net monthly fee" value={formatPKR(netMonthlyFee(student))} />
              <InfoRow label="Admission fee" value={`${formatPKR(student.admissionFee)}${fee.admissionFeeBalance ? ` · ${formatPKR(fee.admissionFeeBalance)} unpaid` : ' · paid'}`} />
              <InfoRow label="Next due date" value={student.status === 'Active' ? formatDate(fee.nextDueDate) : '—'} />
              <InfoRow label="Overdue" value={fee.overdueAmount ? <span className="text-rose-600">{formatPKR(fee.overdueAmount)} ({fee.overdueMonths} month)</span> : 'None'} />
            </dl>
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Academic information" subtitle={student.school || 'School not provided'} icon={BookOpen} />
            <div className="p-5">
              <div className="mb-4 flex flex-wrap gap-1.5">
                <Badge tone="blue">{student.className}</Badge>
                {student.subjects.map((s) => (
                  <Badge key={s} tone="sky">
                    {s}
                  </Badge>
                ))}
              </div>
              {myBatches.length === 0 ? (
                <p className="rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-700">No batch assigned. Edit the profile to assign a batch.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {myBatches.map((b) => (
                    <div key={b.id} className="rounded-xl border border-slate-200 p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[13px] font-semibold text-slate-800">
                          {b.subject} · {b.code}
                        </p>
                        <Badge tone="gray">{b.name}</Badge>
                      </div>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5" /> {b.days.join(', ')}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {batchTimeLabel(b)}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {b.room || '—'} · {insName(b.instructorId)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {clashes.length > 0 && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">⚠ Timing clash between {clashes.map(([a, b]) => `${a.code} & ${b.code}`).join(', ')}.</p>}
            </div>
          </Card>

          <Card>
            <div className="border-b border-slate-100 px-5">
              <Tabs
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: 'ledger', label: 'Monthly fee ledger', count: fee.ledger.length },
                  { value: 'payments', label: 'Payment history', count: history.length },
                  { value: 'log', label: 'Change log', count: log.length },
                ]}
              />
            </div>
            {tab === 'ledger' && <DataTable columns={ledgerCols} rows={[...fee.ledger].reverse()} rowKey={(r) => r.key} dense empty={<EmptyState title="No fee periods yet" />} />}
            {tab === 'payments' && <DataTable columns={paymentCols} rows={history} dense empty={<EmptyState icon={ReceiptText} title="No payments recorded" message="Collected fees will appear here with printable receipts." />} />}
            {tab === 'log' && (
              <div className="p-5">
                {log.length === 0 ? (
                  <EmptyState icon={History} title="No changes recorded" message="Edits to this profile are logged here." />
                ) : (
                  <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                    {log.map((a) => (
                      <li key={a.id}>
                        <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-600" />
                        <p className="text-[13px] font-medium text-slate-800">{a.message}</p>
                        <p className="text-xs text-slate-500">
                          {a.by} · {formatDateTime(a.at)}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteStudent(student.id);
          toast.success('Student deleted', `${student.name} was removed.`);
          navigate('/students');
        }}
        title="Delete student?"
        message={`This permanently deletes ${student.name} (${student.regNo}) and ${history.length} payment record(s). Consider marking the student as "Left" instead to keep history.`}
      />
    </div>
  );
}
