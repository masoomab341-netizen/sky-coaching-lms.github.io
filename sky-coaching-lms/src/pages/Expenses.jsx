import { useMemo, useState } from 'react';
import { CalendarRange, Download, FileText, FilterX, Paperclip, Pencil, PieChart as PieIcon, Plus, Receipt, Trash2, TrendingUp, Wallet, Banknote } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useToast } from '../context/ToastContext';
import { useTableControls } from '../hooks/useTableControls';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import DataTable from '../components/ui/DataTable';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import StatCard from '../components/ui/StatCard';
import { Badge } from '../components/ui/Badge';
import { FilterSelect } from '../components/ui/FormField';
import DateRangeFilter, { resolveRange } from '../components/ui/DateRangeFilter';
import { PageHeader, SearchInput } from '../components/ui/misc';
import { DonutChart, IncomeExpenseChart, PALETTE } from '../components/charts/Charts';
import { EXPENSE_MODES } from '../components/expenses/ExpenseForm';
import { formatDate, isBetween, lastMonths, monthKey, monthLabel } from '../utils/date';
import { formatPKR } from '../utils/format';
import { exportCSV } from '../utils/export';
import { groupSum, incomeExpenseSeries, sumBy } from '../utils/metrics';

export default function Expenses() {
  const { expenses, payments, settings, instructors, today, deleteExpense } = useData();
  const actions = useActions();
  const toast = useToast();
  const [preset, setPreset] = useState('this');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [filters, setFilters] = useState({ category: '', mode: '' });
  const [toDelete, setToDelete] = useState(null);
  const [preview, setPreview] = useState(null);
  const [year, setYear] = useState(today.slice(0, 4));
  const range = resolveRange(preset, custom);
  const setFilter = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }));

  const filtered = useMemo(
    () => expenses.filter((e) => isBetween(e.date, range.from, range.to) && (!filters.category || e.category === filters.category) && (!filters.mode || e.mode === filters.mode)),
    [expenses, range.from, range.to, filters],
  );
  const controls = useTableControls(filtered, {
    searchFn: (e, q) => [e.description, e.category, e.addedBy, e.mode].some((v) => v?.toLowerCase().includes(q)),
    sortFns: { date: (e) => e.date, category: (e) => e.category, amount: (e) => Number(e.amount) },
    initialSort: { key: 'date', dir: 'desc' },
  });

  const thisMonth = monthKey(today);
  const stats = useMemo(() => {
    const monthRows = expenses.filter((e) => monthKey(e.date) === thisMonth);
    const yearRows = expenses.filter((e) => e.date.startsWith(today.slice(0, 4)));
    const last6 = lastMonths(6).map((k) => sumBy(expenses.filter((e) => monthKey(e.date) === k), (e) => e.amount));
    return {
      month: sumBy(monthRows, (e) => e.amount),
      year: sumBy(yearRows, (e) => e.amount),
      salaries: sumBy(monthRows.filter((e) => e.category === 'Instructor Salary'), (e) => e.amount),
      avg: Math.round(last6.reduce((a, b) => a + b, 0) / 6),
    };
  }, [expenses, thisMonth, today]);

  const filteredTotal = sumBy(controls.allRows, (e) => e.amount);
  const categoryData = useMemo(() => groupSum(controls.allRows, (e) => e.category, (e) => e.amount).map((d, i) => ({ ...d, color: PALETTE[i % PALETTE.length] })), [controls.allRows]);
  const series = useMemo(() => incomeExpenseSeries(payments, expenses, 6), [payments, expenses]);

  const years = useMemo(() => [...new Set([today.slice(0, 4), ...expenses.map((e) => e.date.slice(0, 4))])].sort().reverse(), [expenses, today]);
  const yearly = useMemo(() => {
    const cats = settings.expenseCategories;
    const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
    return months.map((m) => {
      const rows = expenses.filter((e) => monthKey(e.date) === m);
      const income = sumBy(payments.filter((p) => monthKey(p.date) === m), (p) => p.amountPaid);
      const byCat = Object.fromEntries(cats.map((c) => [c, sumBy(rows.filter((e) => e.category === c), (e) => e.amount)]));
      return { key: m, label: monthLabel(m), total: sumBy(rows, (e) => e.amount), income, byCat, future: m > thisMonth };
    });
  }, [expenses, payments, year, settings.expenseCategories, thisMonth]);

  const insName = (id) => instructors.find((i) => i.id === id)?.name;

  const columns = [
    { key: 'date', header: 'Date', sortable: true, render: (e) => formatDate(e.date) },
    { key: 'category', header: 'Category', sortable: true, render: (e) => <Badge tone={e.category === 'Instructor Salary' ? 'violet' : 'blue'}>{e.category}</Badge> },
    {
      key: 'description',
      header: 'Description',
      render: (e) => (
        <div className="max-w-xs">
          <p className="truncate text-[13px] text-slate-800">{e.description}</p>
          {e.instructorId && <p className="text-xs text-violet-600">Linked salary · {insName(e.instructorId) || 'Deleted instructor'}</p>}
        </div>
      ),
    },
    { key: 'mode', header: 'Mode', hideOnMobile: true, render: (e) => <Badge tone="gray">{e.mode}</Badge> },
    { key: 'addedBy', header: 'Added by', hideOnMobile: true, render: (e) => <span className="text-[13px]">{e.addedBy}</span> },
    {
      key: 'attachment',
      header: 'File',
      render: (e) =>
        e.attachment ? (
          <button type="button" onClick={(ev) => { ev.stopPropagation(); setPreview(e); }} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-800">
            <Paperclip className="h-3 w-3" /> View
          </button>
        ) : (
          <span className="text-xs text-slate-300">—</span>
        ),
    },
    { key: 'amount', header: 'Amount', sortable: true, align: 'right', render: (e) => <span className="font-semibold text-slate-900">{formatPKR(e.amount)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (e) => (
        <div className="flex justify-end gap-1">
          <Button size="icon-sm" variant="ghost" title="Edit" onClick={() => actions.openExpenseForm(e)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="icon-sm" variant="ghost" title="Delete" className="hover:bg-rose-50 hover:text-rose-600" onClick={() => setToDelete(e)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const doExport = () => {
    exportCSV(`expenses-${today}`, [
      { header: 'Date', value: (e) => e.date },
      { header: 'Category', value: (e) => e.category },
      { header: 'Description', value: (e) => e.description },
      { header: 'Amount (PKR)', value: (e) => e.amount },
      { header: 'Payment Mode', value: (e) => e.mode },
      { header: 'Added By', value: (e) => e.addedBy },
      { header: 'Attachment', value: (e) => e.attachment?.name || '' },
    ], controls.allRows);
    toast.success('Export ready', `${controls.total} expense(s) downloaded.`);
  };

  const yearTotal = yearly.reduce((s, m) => s + m.total, 0);
  const yearIncome = yearly.reduce((s, m) => s + m.income, 0);
  const activeCats = settings.expenseCategories.filter((c) => yearly.some((m) => m.byCat[c] > 0));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        subtitle="Track running costs — salaries, rent, utilities and more"
        actions={
          <>
            <Button variant="outline" icon={Download} onClick={doExport} disabled={!controls.total}>
              Export CSV
            </Button>
            <Button icon={Plus} onClick={() => actions.openExpenseForm()}>
              Add Expense
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="This month" value={formatPKR(stats.month)} icon={Wallet} accent="navy" hint={monthLabel(thisMonth, true)} />
        <StatCard label="This year" value={formatPKR(stats.year)} icon={CalendarRange} accent="sky" hint={`Since 1 Jan ${today.slice(0, 4)}`} />
        <StatCard label="Salaries this month" value={formatPKR(stats.salaries)} icon={Banknote} accent="violet" hint="Auto-linked from Instructors" />
        <StatCard label="Monthly average" value={formatPKR(stats.avg)} icon={TrendingUp} accent="slate" hint="Last 6 months" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Income vs Expenses" subtitle="Fee collected vs money spent — last 6 months" icon={TrendingUp} />
          <div className="p-4 pt-5">
            <IncomeExpenseChart data={series} height={260} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Expenses by category" subtitle="For the current filters" icon={PieIcon} />
          <div className="p-5">
            <DonutChart data={categoryData} centerLabel="Total" centerValue={formatPKR(filteredTotal, { compact: true })} height={180} />
            <div className="mt-4 max-h-40 space-y-1.5 overflow-y-auto text-[13px]">
              {categoryData.length === 0 && <p className="text-center text-slate-400">No expenses in this period</p>}
              {categoryData.map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 text-slate-600">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c.color }} />
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className="font-semibold text-slate-900">{formatPKR(c.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Expense history" subtitle={`${controls.total} record(s) · total ${formatPKR(filteredTotal)}`} icon={Receipt} />
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
          <SearchInput value={controls.query} onChange={controls.setQuery} placeholder="Search description, category…" className="xl:w-72" />
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <FilterSelect value={filters.category} onChange={setFilter('category')} options={settings.expenseCategories} placeholder="All categories" className="w-48" />
            <FilterSelect value={filters.mode} onChange={setFilter('mode')} options={EXPENSE_MODES} placeholder="All modes" className="w-32" />
            <DateRangeFilter preset={preset} onPresetChange={setPreset} custom={custom} onCustomChange={setCustom} presets={[{ value: 'this', label: 'This Month' }, { value: 'last', label: 'Last Month' }, { value: 'year', label: 'This Year' }, { value: 'all', label: 'All' }, { value: 'custom', label: 'Custom' }]} />
          </div>
          {(filters.category || filters.mode) && (
            <Button variant="ghost" size="sm" icon={FilterX} onClick={() => setFilters({ category: '', mode: '' })}>
              Clear
            </Button>
          )}
        </div>
        <DataTable
          columns={columns}
          rows={controls.rows}
          controls={controls}
          empty={<EmptyState icon={Receipt} title={expenses.length ? 'No expenses in this period' : 'No expenses yet'} message={expenses.length ? 'Try a different date range or filter.' : 'Add your first expense to start tracking costs.'} action={<Button icon={Plus} onClick={() => actions.openExpenseForm()}>Add Expense</Button>} />}
          footer={
            controls.total > 0 && (
              <tfoot>
                <tr className="bg-slate-50/80">
                  <td colSpan={columns.length - 2} className="px-4 py-3 text-right text-[13px] font-semibold text-slate-600">
                    Total ({controls.total})
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-slate-900">{formatPKR(filteredTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            )
          }
        />
      </Card>

      <Card>
        <CardHeader
          title="Yearly summary"
          subtitle={`Month-by-month expenses for ${year} · total ${formatPKR(yearTotal)} · income ${formatPKR(yearIncome)}`}
          icon={CalendarRange}
          actions={<FilterSelect value={year} onChange={(v) => setYear(v || today.slice(0, 4))} options={years} placeholder="Year" className="w-28" />}
        />
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-[13px]">
            <thead>
              <tr>
                <th className="table-th">Month</th>
                {activeCats.map((c) => (
                  <th key={c} className="table-th text-right">
                    {c}
                  </th>
                ))}
                <th className="table-th text-right">Total expenses</th>
                <th className="table-th text-right">Fee income</th>
                <th className="table-th text-right">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {yearly.map((m) => (
                <tr key={m.key} className={m.future ? 'text-slate-300' : 'hover:bg-slate-50/60'}>
                  <td className="table-td font-medium">{m.label}</td>
                  {activeCats.map((c) => (
                    <td key={c} className="table-td text-right">
                      {m.byCat[c] ? formatPKR(m.byCat[c]) : '—'}
                    </td>
                  ))}
                  <td className="table-td text-right font-semibold">{m.total ? formatPKR(m.total) : '—'}</td>
                  <td className="table-td text-right text-emerald-700">{m.income ? formatPKR(m.income) : '—'}</td>
                  <td className={`table-td text-right font-semibold ${m.income - m.total >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{m.total || m.income ? formatPKR(m.income - m.total) : '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-semibold">
                <td className="table-td">Total {year}</td>
                {activeCats.map((c) => (
                  <td key={c} className="table-td text-right">
                    {formatPKR(yearly.reduce((s, m) => s + m.byCat[c], 0))}
                  </td>
                ))}
                <td className="table-td text-right">{formatPKR(yearTotal)}</td>
                <td className="table-td text-right text-emerald-700">{formatPKR(yearIncome)}</td>
                <td className={`table-td text-right ${yearIncome - yearTotal >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{formatPKR(yearIncome - yearTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.attachment?.name || 'Attachment'} subtitle={preview?.description} icon={Paperclip} size="lg">
        {preview?.attachment?.type?.startsWith('image/') ? (
          <img src={preview.attachment.dataUrl} alt={preview.attachment.name} className="mx-auto max-h-[70vh] rounded-xl border border-slate-200" />
        ) : preview?.attachment ? (
          <div className="space-y-3">
            <object data={preview.attachment.dataUrl} type="application/pdf" className="h-[65vh] w-full rounded-xl border border-slate-200">
              <EmptyState icon={FileText} title="PDF preview not supported here" />
            </object>
            <a href={preview.attachment.dataUrl} download={preview.attachment.name} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
              <Download className="h-4 w-4" /> Download PDF
            </a>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          deleteExpense(toDelete.id);
          toast.success('Expense deleted', 'Totals and net income have been updated.');
        }}
        title="Delete expense?"
        message={toDelete && `Delete "${toDelete.description}" (${formatPKR(toDelete.amount)})?${toDelete.instructorId ? ' This is a salary payment — it will also disappear from the instructor’s salary log.' : ''} This cannot be undone.`}
      />
    </div>
  );
}
