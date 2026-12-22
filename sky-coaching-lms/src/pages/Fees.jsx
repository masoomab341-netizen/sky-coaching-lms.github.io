import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlarmClock, Banknote, CheckCircle2, CircleDashed, Download, FileWarning, Hourglass, Printer, ReceiptText, Trash2, Wallet, ListChecks } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useToast } from '../context/ToastContext';
import { useTableControls } from '../hooks/useTableControls';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import DataTable from '../components/ui/DataTable';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import StatCard from '../components/ui/StatCard';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { FilterSelect } from '../components/ui/FormField';
import DateRangeFilter, { resolveRange } from '../components/ui/DateRangeFilter';
import { Avatar, PageHeader, SearchInput, Tabs } from '../components/ui/misc';
import { formatDate, isBetween, monthLabel } from '../utils/date';
import { formatPKR } from '../utils/format';
import { allLedgerRows, FEE_STATUS, MONTHLY_FEE, PAYMENT_MODES, PAYMENT_TYPES } from '../utils/fees';
import { exportCSV, printElement } from '../utils/export';
import { sumBy } from '../utils/metrics';

const TAB_DEFS = [
  { value: 'payments', label: 'All Payments', icon: ReceiptText },
  { value: 'paid', label: 'Paid', icon: CheckCircle2 },
  { value: 'partial', label: 'Partially Paid', icon: CircleDashed },
  { value: 'unpaid', label: 'Unpaid', icon: Hourglass },
  { value: 'overdue', label: 'Overdue', icon: FileWarning },
  { value: 'upcoming', label: 'Upcoming Dues', icon: AlarmClock },
];

export default function Fees() {
  const { students, payments, settings, feeSummaries, today, deletePayment } = useData();
  const actions = useActions();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TAB_DEFS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'payments';
  const [preset, setPreset] = useState('all');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [filters, setFilters] = useState({ className: '', mode: '', type: '' });
  const [toVoid, setToVoid] = useState(null);
  const printRef = useRef(null);
  const range = resolveRange(preset, custom);
  const setFilter = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }));
  const studentById = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);

  // ----- ledger rows (one per student per month) -----
  const ledger = useMemo(() => allLedgerRows(students, payments, settings, today), [students, payments, settings, today]);
  const reminderWindow = settings.reminderDays ?? 5;
  const byTab = useMemo(
    () => ({
      paid: ledger.filter((r) => r.status === FEE_STATUS.PAID),
      partial: ledger.filter((r) => r.isPartial),
      unpaid: ledger.filter((r) => r.status === FEE_STATUS.UNPAID),
      overdue: ledger.filter((r) => r.status === FEE_STATUS.OVERDUE),
      upcoming: ledger.filter((r) => r.balance > 0 && r.dueDate >= today && r.daysUntilDue <= reminderWindow && r.student.status === 'Active'),
    }),
    [ledger, today, reminderWindow],
  );

  const stats = useMemo(() => {
    const scoped = payments.filter((p) => isBetween(p.date, range.from, range.to));
    return {
      collected: sumBy(scoped, (p) => p.amountPaid),
      count: scoped.length,
      pending: sumBy(students.filter((s) => s.status === 'Active'), (s) => feeSummaries[s.id]?.pendingAmount),
      overdue: sumBy(students, (s) => feeSummaries[s.id]?.overdueAmount),
      overdueStudents: students.filter((s) => feeSummaries[s.id]?.overdueAmount > 0).length,
      partial: byTab.partial.length,
      partialBalance: sumBy(byTab.partial, (r) => r.balance),
    };
  }, [payments, range.from, range.to, students, feeSummaries, byTab.partial]);

  // ----- payments tab -----
  const paymentRows = useMemo(
    () =>
      payments.filter((p) => {
        const s = studentById[p.studentId];
        return isBetween(p.date, range.from, range.to) && (!filters.mode || p.mode === filters.mode) && (!filters.type || p.type === filters.type) && (!filters.className || s?.className === filters.className);
      }),
    [payments, studentById, range.from, range.to, filters],
  );
  const payControls = useTableControls(paymentRows, {
    searchFn: (p, q) => [p.receiptNo, studentById[p.studentId]?.name, studentById[p.studentId]?.regNo, p.remarks].some((v) => v?.toLowerCase().includes(q)),
    sortFns: { receiptNo: (p) => p.receiptNo, date: (p) => p.date + p.receiptNo, student: (p) => studentById[p.studentId]?.name, amountPaid: (p) => Number(p.amountPaid) },
    initialSort: { key: 'date', dir: 'desc' },
  });

  // ----- status tabs -----
  const ledgerRows = useMemo(() => (byTab[tab] || []).filter((r) => !filters.className || r.student.className === filters.className), [byTab, tab, filters.className]);
  const ledgerControls = useTableControls(ledgerRows, {
    searchFn: (r, q) => [r.student.name, r.student.regNo, r.student.mobile, r.student.parentMobile, r.label].some((v) => v?.toLowerCase().includes(q)),
    sortFns: { student: (r) => r.student.name, period: (r) => r.key, dueDate: (r) => r.dueDate, balance: (r) => r.balance, daysOverdue: (r) => r.daysOverdue },
    initialSort: tab === 'overdue' ? { key: 'daysOverdue', dir: 'desc' } : { key: 'dueDate', dir: tab === 'paid' ? 'desc' : 'asc' },
  });

  const studentCell = (s) =>
    s ? (
      <Link to={`/students/${s.id}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-2.5">
        <Avatar name={s.name} src={s.photo?.dataUrl} size="xs" />
        <span className="min-w-0">
          <span className="block truncate font-semibold text-slate-800 hover:text-brand-800">{s.name}</span>
          <span className="block truncate text-xs text-slate-500">
            {s.regNo} · {s.className}
          </span>
        </span>
      </Link>
    ) : (
      <span className="text-slate-400">Deleted student</span>
    );

  const paymentColumns = [
    { key: 'receiptNo', header: 'Receipt No.', sortable: true, render: (p) => <span className="font-mono text-xs font-semibold text-brand-900">{p.receiptNo}</span> },
    { key: 'date', header: 'Date', sortable: true, render: (p) => formatDate(p.date) },
    { key: 'student', header: 'Student', sortable: true, render: (p) => studentCell(studentById[p.studentId]) },
    { key: 'for', header: 'Paid for', render: (p) => (p.type === MONTHLY_FEE ? monthLabel(p.period) : <Badge tone="violet">{p.type}</Badge>) },
    { key: 'mode', header: 'Mode', hideOnMobile: true, render: (p) => <Badge tone="gray">{p.mode}</Badge> },
    { key: 'amountPaid', header: 'Amount', sortable: true, align: 'right', render: (p) => <span className="font-semibold text-slate-900">{formatPKR(p.amountPaid)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (p) => {
        const rem = Math.max(0, (Number(p.balanceBefore ?? p.amountDue) || 0) - Number(p.amountPaid));
        return rem > 0 ? <Badge tone="orange" dot>Partial · {formatPKR(rem)} left</Badge> : <Badge tone="green" dot>Full</Badge>;
      },
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (p) => (
        <div className="no-print flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="xs" variant="ghost" icon={ReceiptText} onClick={() => actions.openReceipt(p)}>
            Receipt
          </Button>
          <Button size="icon-sm" variant="ghost" className="hover:bg-rose-50 hover:text-rose-600" title="Void receipt" onClick={() => setToVoid(p)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const ledgerColumns = [
    { key: 'student', header: 'Student', sortable: true, render: (r) => studentCell(r.student) },
    { key: 'period', header: 'Month', sortable: true, render: (r) => <span className="font-medium">{r.label}</span> },
    { key: 'dueDate', header: 'Due date', sortable: true, render: (r) => formatDate(r.dueDate) },
    { key: 'due', header: 'Amount due', align: 'right', render: (r) => formatPKR(r.due) },
    { key: 'paid', header: 'Paid', align: 'right', render: (r) => <span className="text-emerald-700">{formatPKR(r.paid)}</span> },
    { key: 'balance', header: 'Balance', sortable: true, align: 'right', render: (r) => <span className={r.balance ? 'font-semibold text-rose-600' : 'text-slate-400'}>{formatPKR(r.balance)}</span> },
    {
      key: 'daysOverdue',
      header: tab === 'upcoming' ? 'Due in' : 'Status',
      sortable: tab === 'overdue',
      render: (r) =>
        tab === 'upcoming' ? (
          <Badge tone="orange" dot>{r.daysUntilDue === 0 ? 'Today' : `${r.daysUntilDue} day(s)`}</Badge>
        ) : (
          <div className="flex items-center gap-1.5">
            <StatusBadge status={r.status} />
            {r.daysOverdue > 0 && <span className="text-xs font-medium text-rose-500">{r.daysOverdue} days</span>}
          </div>
        ),
    },
    { key: 'contact', header: 'Parent contact', hideOnMobile: true, render: (r) => <span className="text-[13px]">{r.student.parentMobile}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (r) =>
        r.balance > 0 && r.student.status === 'Active' ? (
          <Button size="xs" variant={tab === 'overdue' ? 'danger-soft' : 'secondary'} className="no-print" onClick={(e) => { e.stopPropagation(); actions.openFeeForm({ studentId: r.student.id, period: r.key }); }}>
            Collect
          </Button>
        ) : null,
    },
  ];

  const tabs = TAB_DEFS.map((t) => ({ ...t, count: t.value === 'payments' ? payments.length : byTab[t.value].length }));
  const isPayments = tab === 'payments';
  const controls = isPayments ? payControls : ledgerControls;

  const doExport = () => {
    if (isPayments) {
      exportCSV(`fee-payments-${today}`, [
        { header: 'Receipt No', value: (p) => p.receiptNo },
        { header: 'Date', value: (p) => p.date },
        { header: 'Reg No', value: (p) => studentById[p.studentId]?.regNo },
        { header: 'Student', value: (p) => studentById[p.studentId]?.name },
        { header: 'Class', value: (p) => studentById[p.studentId]?.className },
        { header: 'Type', value: (p) => p.type },
        { header: 'Period', value: (p) => (p.period ? monthLabel(p.period) : '') },
        { header: 'Mode', value: (p) => p.mode },
        { header: 'Amount Paid (PKR)', value: (p) => p.amountPaid },
        { header: 'Next Due', value: (p) => p.nextDueDate },
        { header: 'Remarks', value: (p) => p.remarks },
      ], payControls.allRows);
    } else {
      exportCSV(`fees-${tab}-${today}`, [
        { header: 'Reg No', value: (r) => r.student.regNo },
        { header: 'Student', value: (r) => r.student.name },
        { header: 'Class', value: (r) => r.student.className },
        { header: 'Month', value: (r) => r.label },
        { header: 'Due Date', value: (r) => r.dueDate },
        { header: 'Amount Due', value: (r) => r.due },
        { header: 'Paid', value: (r) => r.paid },
        { header: 'Balance', value: (r) => r.balance },
        { header: 'Status', value: (r) => r.status },
        { header: 'Days Overdue', value: (r) => r.daysOverdue },
        { header: 'Parent Mobile', value: (r) => r.student.parentMobile },
      ], ledgerControls.allRows);
    }
    toast.success('Export ready', `${controls.total} record(s) downloaded as CSV (opens in Excel).`);
  };

  return (
    <div>
      <PageHeader
        title="Fee Management"
        subtitle="Collect fees, print receipts and follow up on dues"
        actions={
          <>
            <Button variant="outline" icon={Printer} onClick={() => printElement(printRef.current, 'Fee records')} disabled={!controls.total}>
              Print
            </Button>
            <Button variant="outline" icon={Download} onClick={doExport} disabled={!controls.total}>
              Export CSV
            </Button>
            <Button icon={Wallet} onClick={() => actions.openFeeForm()}>
              Collect Fee
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Collected" value={formatPKR(stats.collected)} icon={Banknote} accent="green" hint={`${stats.count} payment(s) · ${preset === 'all' ? 'all time' : 'selected period'}`} onClick={() => setParams({})} />
        <StatCard label="Total Pending" value={formatPKR(stats.pending)} icon={Hourglass} accent="orange" hint={`Due within ${reminderWindow} days`} onClick={() => setParams({ tab: 'upcoming' })} />
        <StatCard label="Total Overdue" value={formatPKR(stats.overdue)} icon={FileWarning} accent="red" hint={`${stats.overdueStudents} student(s)`} onClick={() => setParams({ tab: 'overdue' })} />
        <StatCard label="Partially Paid" value={stats.partial} icon={CircleDashed} accent="sky" hint={`${formatPKR(stats.partialBalance)} balance remaining`} onClick={() => setParams({ tab: 'partial' })} />
      </div>

      <Card>
        <div className="border-b border-slate-100 px-4">
          <Tabs tabs={tabs} value={tab} onChange={(v) => setParams(v === 'payments' ? {} : { tab: v })} />
        </div>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
          <SearchInput value={controls.query} onChange={controls.setQuery} placeholder={isPayments ? 'Search receipt no., student, reg. no.…' : 'Search student, reg. no., mobile…'} className="xl:w-80" />
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <FilterSelect value={filters.className} onChange={setFilter('className')} options={settings.classes} placeholder="All classes" className="w-36" />
            {isPayments && (
              <>
                <FilterSelect value={filters.type} onChange={setFilter('type')} options={PAYMENT_TYPES} placeholder="All types" className="w-40" />
                <FilterSelect value={filters.mode} onChange={setFilter('mode')} options={PAYMENT_MODES} placeholder="All modes" className="w-36" />
                <DateRangeFilter preset={preset} onPresetChange={setPreset} custom={custom} onCustomChange={setCustom} presets={[{ value: 'all', label: 'All time' }, { value: 'this', label: 'This Month' }, { value: 'last', label: 'Last Month' }, { value: 'custom', label: 'Custom' }]} />
              </>
            )}
          </div>
        </div>
        {tab === 'upcoming' && <p className="flex items-center gap-2 border-b border-slate-100 bg-amber-50/60 px-4 py-2.5 text-xs text-amber-800"><ListChecks className="h-4 w-4" /> Students whose fee is due in the next {reminderWindow} days — follow up by phone or WhatsApp.</p>}
        <div ref={printRef}>
          {isPayments ? (
            <DataTable columns={paymentColumns} rows={payControls.rows} controls={payControls} empty={<EmptyState icon={ReceiptText} title={payments.length ? 'No payments match your filters' : 'No payments yet'} message={payments.length ? 'Try a different date range or search.' : 'Collected fees will appear here.'} />} />
          ) : (
            <DataTable
              columns={ledgerColumns}
              rows={ledgerControls.rows}
              controls={ledgerControls}
              rowKey={(r) => `${r.studentId}-${r.key}`}
              empty={<EmptyState icon={CheckCircle2} title="Nothing in this list" message={tab === 'overdue' ? 'No overdue fees — great job!' : 'No records match this status.'} />}
            />
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(toVoid)}
        onClose={() => setToVoid(null)}
        onConfirm={() => {
          deletePayment(toVoid.id);
          toast.success('Receipt voided', `${toVoid.receiptNo} was deleted. Balances recalculated.`);
        }}
        title="Void this receipt?"
        message={toVoid && `Receipt ${toVoid.receiptNo} for ${formatPKR(toVoid.amountPaid)} will be deleted and the student's balance will increase. This cannot be undone.`}
      />
    </div>
  );
}
