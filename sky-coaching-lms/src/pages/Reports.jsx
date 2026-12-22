import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, BookUser, CalendarRange, ClipboardList, Download, FileWarning, GraduationCap, Layers, LineChart, PieChart, Printer, Receipt, UserSquare2, Users, Wallet } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/Badge';
import { FilterSelect } from '../components/ui/FormField';
import DateRangeFilter, { resolveRange } from '../components/ui/DateRangeFilter';
import { PageHeader, ProgressBar } from '../components/ui/misc';
import { HorizontalBarChart, IncomeExpenseChart } from '../components/charts/Charts';
import { LogoMark } from '../layout/Logo';
import { addMonths, formatDate, isBetween, monthKey, monthLabel, todayISO } from '../utils/date';
import { cn, formatPKR } from '../utils/format';
import { allLedgerRows, netMonthlyFee } from '../utils/fees';
import { batchDurationMinutes } from '../utils/schedule';
import { exportCSV, printElement } from '../utils/export';
import { groupSum, sumBy } from '../utils/metrics';

const REPORTS = [
  { id: 'admissions', label: 'Student Admission Report', icon: GraduationCap, usesDate: true, usesClass: true },
  { id: 'status', label: 'Active / Inactive Students', icon: Users, usesClass: true },
  { id: 'classWise', label: 'Class-wise Student Report', icon: BookUser },
  { id: 'occupancy', label: 'Batch Occupancy Report', icon: Layers, usesClass: true },
  { id: 'feeCollection', label: 'Monthly Fee Collection', icon: Wallet, usesDate: true, usesClass: true },
  { id: 'dues', label: 'Pending & Overdue Fees', icon: FileWarning, usesClass: true },
  { id: 'instructors', label: 'Instructor Report', icon: UserSquare2, usesDate: true },
  { id: 'monthlyExpense', label: 'Monthly Expense Report', icon: Receipt, usesDate: true },
  { id: 'yearlyExpense', label: 'Yearly Expense Report', icon: CalendarRange },
  { id: 'incomeExpense', label: 'Income vs Expense Report', icon: LineChart, usesDate: true, usesClass: true },
];

/** Month keys between two dates (inclusive). */
function monthsBetween(from, to) {
  const out = [];
  let cur = `${monthKey(from)}-01`;
  const end = monthKey(to);
  let guard = 0;
  while (monthKey(cur) <= end && guard < 120) {
    out.push(monthKey(cur));
    cur = addMonths(cur, 1);
    guard += 1;
  }
  return out;
}

export default function Reports() {
  const data = useData();
  const { students, batches, instructors, payments, expenses, settings, feeSummaries, batchInfo, today } = data;
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const reportId = REPORTS.some((r) => r.id === params.get('report')) ? params.get('report') : 'admissions';
  const report = REPORTS.find((r) => r.id === reportId);
  const [preset, setPreset] = useState('year');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [classFilter, setClassFilter] = useState('');
  const [year, setYear] = useState(today.slice(0, 4));
  const printRef = useRef(null);

  const range = resolveRange(preset, custom);
  const earliest = [...students.map((s) => s.admissionDate), ...payments.map((p) => p.date), ...expenses.map((e) => e.date)].sort()[0] || today;
  const effFrom = range.from || earliest;
  const effTo = range.to && range.to < todayISO() ? range.to : today;

  const scopedStudents = students.filter((s) => !classFilter || s.className === classFilter);
  const scopedIds = new Set(scopedStudents.map((s) => s.id));
  const insName = (id) => instructors.find((i) => i.id === id)?.name || 'Unassigned';

  // Every report returns { columns, rows, summary, chart }
  const built = useMemo(() => {
    switch (reportId) {
      case 'admissions': {
        const rows = scopedStudents.filter((s) => isBetween(s.admissionDate, range.from, range.to)).sort((a, b) => a.admissionDate.localeCompare(b.admissionDate));
        return {
          rows,
          columns: [
            { header: 'Reg. No.', value: (s) => s.regNo },
            { header: 'Student', value: (s) => s.name },
            { header: 'Father', value: (s) => s.fatherName },
            { header: 'Class', value: (s) => s.className },
            { header: 'Subjects', value: (s) => s.subjects.join(', ') },
            { header: 'Admission Date', value: (s) => formatDate(s.admissionDate) },
            { header: 'Monthly Fee', value: (s) => formatPKR(netMonthlyFee(s)), raw: (s) => netMonthlyFee(s), align: 'right' },
            { header: 'Status', value: (s) => s.status, render: (s) => <StatusBadge status={s.status} /> },
          ],
          summary: [
            ['Admissions', rows.length],
            ['Still active', rows.filter((s) => s.status === 'Active').length],
            ['Monthly fee value', formatPKR(sumBy(rows, netMonthlyFee))],
          ],
          chart: <HorizontalBarChart data={groupSum(rows, (s) => s.className, () => 1)} currency={false} height={Math.max(140, 40 * new Set(rows.map((s) => s.className)).size)} color="palette" />,
        };
      }
      case 'status': {
        const rows = [...scopedStudents].sort((a, b) => a.status.localeCompare(b.status) || a.name.localeCompare(b.name));
        return {
          rows,
          columns: [
            { header: 'Reg. No.', value: (s) => s.regNo },
            { header: 'Student', value: (s) => s.name },
            { header: 'Class', value: (s) => s.className },
            { header: 'Parent Mobile', value: (s) => s.parentMobile },
            { header: 'Admitted', value: (s) => formatDate(s.admissionDate) },
            { header: 'Status changed', value: (s) => (s.statusChangedAt ? formatDate(s.statusChangedAt) : '—') },
            { header: 'Status', value: (s) => s.status, render: (s) => <StatusBadge status={s.status} /> },
          ],
          summary: ['Active', 'Inactive', 'Left'].map((st) => [st, rows.filter((s) => s.status === st).length]),
        };
      }
      case 'classWise': {
        const rows = settings.classes.map((c) => {
          const list = students.filter((s) => s.className === c);
          const active = list.filter((s) => s.status === 'Active');
          return { id: c, className: c, total: list.length, active: active.length, inactive: list.length - active.length, subjects: groupSum(active.flatMap((s) => s.subjects), (x) => x, () => 1).map((x) => `${x.name} (${x.value})`).join(', '), revenue: sumBy(active, netMonthlyFee), batches: batches.filter((b) => b.className === c).length };
        });
        return {
          rows,
          columns: [
            { header: 'Class', value: (r) => r.className },
            { header: 'Total', value: (r) => r.total, align: 'right' },
            { header: 'Active', value: (r) => r.active, align: 'right' },
            { header: 'Inactive / Left', value: (r) => r.inactive, align: 'right' },
            { header: 'Batches', value: (r) => r.batches, align: 'right' },
            { header: 'Subject enrolments', value: (r) => r.subjects || '—' },
            { header: 'Monthly fee value', value: (r) => formatPKR(r.revenue), raw: (r) => r.revenue, align: 'right' },
          ],
          summary: [
            ['Classes', rows.filter((r) => r.total).length],
            ['Active students', sumBy(rows, (r) => r.active)],
            ['Monthly fee value', formatPKR(sumBy(rows, (r) => r.revenue))],
          ],
          chart: <HorizontalBarChart data={rows.filter((r) => r.active).map((r) => ({ name: r.className, value: r.active }))} currency={false} height={200} color="palette" />,
        };
      }
      case 'occupancy': {
        const rows = batches.filter((b) => !classFilter || b.className === classFilter).map((b) => ({ ...b, info: batchInfo[b.id] })).sort((a, b) => b.info.ratio - a.info.ratio);
        return {
          rows,
          columns: [
            { header: 'Batch', value: (b) => b.code },
            { header: 'Class', value: (b) => b.className },
            { header: 'Subject', value: (b) => b.subject },
            { header: 'Instructor', value: (b) => insName(b.instructorId) },
            { header: 'Capacity', value: (b) => b.info.capacity, align: 'right' },
            { header: 'Filled', value: (b) => b.info.filled, align: 'right' },
            { header: 'Available', value: (b) => b.info.available, align: 'right' },
            { header: 'Occupancy', value: (b) => `${Math.round(b.info.ratio * 100)}%`, render: (b) => <div className="flex w-28 items-center gap-2"><ProgressBar value={b.info.ratio * 100} height="h-1.5" /><span className="text-xs">{Math.round(b.info.ratio * 100)}%</span></div> },
            { header: 'Status', value: (b) => b.info.status, render: (b) => <StatusBadge status={b.info.status} /> },
          ],
          summary: [
            ['Batches', rows.length],
            ['Seats filled', `${sumBy(rows, (b) => b.info.filled)} / ${sumBy(rows, (b) => b.info.capacity)}`],
            ['Full or closed', rows.filter((b) => ['Full', 'Closed'].includes(b.info.status)).length],
          ],
        };
      }
      case 'feeCollection': {
        const ledger = allLedgerRows(scopedStudents, payments, settings, today);
        const rows = monthsBetween(effFrom, effTo).map((m) => {
          const pay = payments.filter((p) => scopedIds.has(p.studentId) && monthKey(p.date) === m);
          const dueRows = ledger.filter((r) => monthKey(r.dueDate) === m);
          const expected = sumBy(dueRows, (r) => r.due);
          const outstanding = sumBy(dueRows, (r) => r.balance);
          return { id: m, month: monthLabel(m), collected: sumBy(pay, (p) => p.amountPaid), count: pay.length, expected, outstanding, rate: expected ? Math.round(((expected - outstanding) / expected) * 100) : 0 };
        });
        return {
          rows,
          columns: [
            { header: 'Month', value: (r) => r.month },
            { header: 'Payments', value: (r) => r.count, align: 'right' },
            { header: 'Fee collected', value: (r) => formatPKR(r.collected), raw: (r) => r.collected, align: 'right' },
            { header: 'Monthly dues', value: (r) => formatPKR(r.expected), raw: (r) => r.expected, align: 'right' },
            { header: 'Still outstanding', value: (r) => formatPKR(r.outstanding), raw: (r) => r.outstanding, align: 'right' },
            { header: 'Recovery rate', value: (r) => `${r.rate}%`, align: 'right' },
          ],
          summary: [
            ['Total collected', formatPKR(sumBy(rows, (r) => r.collected))],
            ['Total dues', formatPKR(sumBy(rows, (r) => r.expected))],
            ['Outstanding', formatPKR(sumBy(rows, (r) => r.outstanding))],
          ],
          chart: <IncomeExpenseChart data={rows.map((r) => ({ label: r.month.split(' ')[0], income: r.collected, expense: r.outstanding }))} height={240} />,
          chartNote: 'Navy = collected, sky = still outstanding',
        };
      }
      case 'dues': {
        const rows = scopedStudents.filter((s) => feeSummaries[s.id]?.balance > 0).map((s) => ({ ...s, f: feeSummaries[s.id] })).sort((a, b) => b.f.overdueAmount - a.f.overdueAmount);
        return {
          rows,
          columns: [
            { header: 'Reg. No.', value: (s) => s.regNo },
            { header: 'Student', value: (s) => s.name },
            { header: 'Class', value: (s) => s.className },
            { header: 'Parent Mobile', value: (s) => s.parentMobile },
            { header: 'Pending', value: (s) => formatPKR(s.f.pendingAmount), raw: (s) => s.f.pendingAmount, align: 'right' },
            { header: 'Overdue', value: (s) => formatPKR(s.f.overdueAmount), raw: (s) => s.f.overdueAmount, align: 'right' },
            { header: 'Months overdue', value: (s) => s.f.overdueMonths, align: 'right' },
            { header: 'Days late', value: (s) => s.f.maxDaysOverdue, align: 'right' },
            { header: 'Fee Status', value: (s) => s.f.status, render: (s) => <StatusBadge status={s.f.status} /> },
          ],
          summary: [
            ['Students', rows.length],
            ['Pending', formatPKR(sumBy(rows, (s) => s.f.pendingAmount))],
            ['Overdue', formatPKR(sumBy(rows, (s) => s.f.overdueAmount))],
          ],
        };
      }
      case 'instructors': {
        const rows = instructors.map((i) => {
          const my = batches.filter((b) => b.instructorId === i.id);
          const paid = sumBy(expenses.filter((e) => e.instructorId === i.id && isBetween(e.date, range.from, range.to)), (e) => e.amount);
          return { ...i, batchCount: my.length, studentCount: sumBy(my, (b) => batchInfo[b.id]?.filled), hours: (sumBy(my, (b) => batchDurationMinutes(b) * b.days.length) / 60).toFixed(1), paid };
        });
        return {
          rows,
          columns: [
            { header: 'Instructor', value: (i) => i.name },
            { header: 'Subjects', value: (i) => i.subjects.join(', ') },
            { header: 'Batches', value: (i) => i.batchCount, align: 'right' },
            { header: 'Students', value: (i) => i.studentCount, align: 'right' },
            { header: 'Hours / week', value: (i) => i.hours, align: 'right' },
            { header: 'Salary type', value: (i) => i.salaryType },
            { header: 'Salary paid (period)', value: (i) => formatPKR(i.paid), raw: (i) => i.paid, align: 'right' },
            { header: 'Contract ends', value: (i) => formatDate(i.contractEnd) },
            { header: 'Status', value: (i) => i.status, render: (i) => <StatusBadge status={i.status} /> },
          ],
          summary: [
            ['Instructors', rows.length],
            ['Teaching hours / week', sumBy(rows, (i) => Number(i.hours)).toFixed(1)],
            ['Salaries paid', formatPKR(sumBy(rows, (i) => i.paid))],
          ],
        };
      }
      case 'monthlyExpense': {
        const scoped = expenses.filter((e) => isBetween(e.date, range.from, range.to));
        const total = sumBy(scoped, (e) => e.amount);
        const rows = groupSum(scoped, (e) => e.category, (e) => e.amount).map((g) => ({ id: g.name, category: g.name, total: g.value, count: scoped.filter((e) => e.category === g.name).length, share: total ? Math.round((g.value / total) * 100) : 0 }));
        return {
          rows,
          columns: [
            { header: 'Category', value: (r) => r.category },
            { header: 'Entries', value: (r) => r.count, align: 'right' },
            { header: 'Amount', value: (r) => formatPKR(r.total), raw: (r) => r.total, align: 'right' },
            { header: 'Share', value: (r) => `${r.share}%`, render: (r) => <div className="flex w-32 items-center gap-2"><ProgressBar value={r.share} tone="bg-brand-600" height="h-1.5" /><span className="text-xs">{r.share}%</span></div> },
          ],
          summary: [
            ['Total expenses', formatPKR(total)],
            ['Entries', scoped.length],
            ['Largest category', rows[0] ? rows[0].category : '—'],
          ],
          chart: <HorizontalBarChart data={rows.map((r) => ({ name: r.category, value: r.total }))} height={Math.max(160, rows.length * 36)} color="palette" />,
        };
      }
      case 'yearlyExpense': {
        const rows = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map((m) => {
          const list = expenses.filter((e) => monthKey(e.date) === m);
          const top = groupSum(list, (e) => e.category, (e) => e.amount)[0];
          return { id: m, month: monthLabel(m), total: sumBy(list, (e) => e.amount), count: list.length, salaries: sumBy(list.filter((e) => e.category === 'Instructor Salary'), (e) => e.amount), top: top ? `${top.name} (${formatPKR(top.value)})` : '—' };
        });
        return {
          rows,
          columns: [
            { header: 'Month', value: (r) => r.month },
            { header: 'Entries', value: (r) => r.count, align: 'right' },
            { header: 'Salaries', value: (r) => formatPKR(r.salaries), raw: (r) => r.salaries, align: 'right' },
            { header: 'Total expenses', value: (r) => formatPKR(r.total), raw: (r) => r.total, align: 'right' },
            { header: 'Largest category', value: (r) => r.top },
          ],
          summary: [
            [`Total ${year}`, formatPKR(sumBy(rows, (r) => r.total))],
            ['Salaries', formatPKR(sumBy(rows, (r) => r.salaries))],
            ['Monthly average', formatPKR(sumBy(rows, (r) => r.total) / Math.max(1, rows.filter((r) => r.total).length))],
          ],
        };
      }
      case 'incomeExpense': {
        const rows = monthsBetween(effFrom, effTo).map((m) => {
          const income = sumBy(payments.filter((p) => scopedIds.has(p.studentId) && monthKey(p.date) === m), (p) => p.amountPaid);
          const expense = sumBy(expenses.filter((e) => monthKey(e.date) === m), (e) => e.amount);
          return { id: m, month: monthLabel(m), label: monthLabel(m).split(' ')[0], income, expense, net: income - expense, margin: income ? Math.round(((income - expense) / income) * 100) : 0 };
        });
        return {
          rows,
          columns: [
            { header: 'Month', value: (r) => r.month },
            { header: 'Fee income', value: (r) => formatPKR(r.income), raw: (r) => r.income, align: 'right' },
            { header: 'Expenses', value: (r) => formatPKR(r.expense), raw: (r) => r.expense, align: 'right' },
            { header: 'Net income', value: (r) => formatPKR(r.net), raw: (r) => r.net, align: 'right', render: (r) => <span className={r.net >= 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-600'}>{formatPKR(r.net)}</span> },
            { header: 'Margin', value: (r) => `${r.margin}%`, align: 'right' },
          ],
          summary: [
            ['Income', formatPKR(sumBy(rows, (r) => r.income))],
            ['Expenses', formatPKR(sumBy(rows, (r) => r.expense))],
            ['Net income', formatPKR(sumBy(rows, (r) => r.net))],
          ],
          chart: <IncomeExpenseChart data={rows} height={260} />,
        };
      }
      default:
        return { rows: [], columns: [], summary: [] };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId, data, classFilter, range.from, range.to, year, effFrom, effTo]);

  const years = [...new Set([today.slice(0, 4), ...expenses.map((e) => e.date.slice(0, 4))])].sort().reverse();
  const periodText = report.id === 'yearlyExpense' ? `Year ${year}` : report.usesDate ? (range.from || range.to ? `${formatDate(range.from || earliest)} – ${formatDate(range.to || today)}` : 'All time') : `As of ${formatDate(today)}`;

  const doExport = () => {
    exportCSV(`${report.id}-report-${today}`, built.columns.map((c) => ({ header: c.header, value: (r) => (c.raw ? c.raw(r) : c.value(r)) })), built.rows);
    toast.success('Export ready', `${report.label} downloaded as CSV (opens in Excel).`);
  };

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Printable, exportable reports across every module"
        actions={
          <>
            <Button variant="outline" icon={Printer} onClick={() => printElement(printRef.current, report.label)} disabled={!built.rows.length}>
              Print
            </Button>
            <Button icon={Download} onClick={doExport} disabled={!built.rows.length}>
              Export CSV / Excel
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit p-2 lg:sticky lg:top-24">
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Select report</p>
          <nav className="space-y-0.5">
            {REPORTS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setParams({ report: r.id })}
                className={cn('flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition', r.id === reportId ? 'bg-brand-50 text-brand-900' : 'text-slate-600 hover:bg-slate-50')}
              >
                <r.icon className={cn('h-4 w-4 shrink-0', r.id === reportId ? 'text-brand-700' : 'text-slate-400')} />
                {r.label}
              </button>
            ))}
          </nav>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card className="flex flex-wrap items-center gap-2 p-3">
            {report.usesDate && <DateRangeFilter preset={preset} onPresetChange={setPreset} custom={custom} onCustomChange={setCustom} presets={[{ value: 'this', label: 'This Month' }, { value: 'last', label: 'Last Month' }, { value: 'year', label: 'This Year' }, { value: 'all', label: 'All' }, { value: 'custom', label: 'Custom' }]} />}
            {report.usesClass && <FilterSelect value={classFilter} onChange={setClassFilter} options={settings.classes} placeholder="All classes" className="w-40" />}
            {report.id === 'yearlyExpense' && <FilterSelect value={year} onChange={(v) => setYear(v || today.slice(0, 4))} options={years} placeholder="Year" className="w-28" />}
            {!report.usesDate && !report.usesClass && report.id !== 'yearlyExpense' && <p className="px-2 text-[13px] text-slate-500">This report shows the current snapshot — no filters needed.</p>}
          </Card>

          <div ref={printRef} className="card overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <LogoMark className="h-10 w-10" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{report.label}</h2>
                  <p className="text-xs text-slate-500">
                    {settings.center.name} · {periodText}
                    {classFilter && report.usesClass ? ` · Class ${classFilter}` : ''}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-400">Generated {formatDate(today)}</p>
            </div>

            <div className="grid gap-3 border-b border-slate-100 p-5 sm:grid-cols-3">
              {built.summary.map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 px-4 py-3">
                  <p className="text-xs font-medium text-slate-500">{k}</p>
                  <p className="mt-0.5 text-lg font-semibold text-slate-900">{v}</p>
                </div>
              ))}
            </div>

            {built.chart && built.rows.length > 0 && (
              <div className="border-b border-slate-100 p-5">
                {built.chart}
                {built.chartNote && <p className="mt-1 text-center text-xs text-slate-400">{built.chartNote}</p>}
              </div>
            )}

            {built.rows.length === 0 ? (
              <EmptyState icon={report.id === 'admissions' ? ClipboardList : BarChart3} title="No data for this report" message="Try a wider date range or a different class." />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead>
                    <tr>
                      <th className="table-th w-10">#</th>
                      {built.columns.map((c) => (
                        <th key={c.header} className={cn('table-th', c.align === 'right' && 'text-right')}>
                          {c.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {built.rows.map((r, idx) => (
                      <tr key={r.id || idx} className="hover:bg-slate-50/60">
                        <td className="table-td text-xs text-slate-400">{idx + 1}</td>
                        {built.columns.map((c) => (
                          <td key={c.header} className={cn('table-td', c.align === 'right' && 'text-right')}>
                            {c.render ? c.render(r) : c.value(r)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
              <PieChart className="mr-1 inline h-3 w-3" />
              {built.rows.length} row(s) · Sky Coaching Center LMS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
