import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, BellRing, Download, Eye, FilterX, Pencil, Trash2, UserCheck, UserPlus, UserSquare2, Users } from 'lucide-react';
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
import { Avatar, PageHeader, SearchInput } from '../components/ui/misc';
import { SALARY_TYPES, INSTRUCTOR_STATUSES } from '../components/instructors/InstructorForm';
import { diffDays, formatDate } from '../utils/date';
import { formatPKR } from '../utils/format';
import { exportCSV } from '../utils/export';

export function salaryText(i) {
  if (i.salaryType === 'Percentage') return `${i.salary}% of fee`;
  if (i.salaryType === 'Per Class') return `${formatPKR(i.salary)} / class`;
  return `${formatPKR(i.salary)} / month`;
}

export function contractBadge(i, today) {
  if (!i.contractEnd) return null;
  const d = diffDays(today, i.contractEnd);
  if (d < 0) return <Badge tone="red" dot>Expired</Badge>;
  if (d <= 15) return <Badge tone="orange" dot>{d} days left</Badge>;
  return <span className="text-xs text-slate-500">Ends {formatDate(i.contractEnd)}</span>;
}

export default function Instructors() {
  const { instructors, batches, settings, today, deleteInstructor } = useData();
  const actions = useActions();
  const toast = useToast();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ subject: '', status: '', salaryType: '' });
  const [toDelete, setToDelete] = useState(null);
  const setFilter = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }));

  const filtered = useMemo(
    () => instructors.filter((i) => (!filters.subject || i.subjects.includes(filters.subject)) && (!filters.status || i.status === filters.status) && (!filters.salaryType || i.salaryType === filters.salaryType)),
    [instructors, filters],
  );
  const controls = useTableControls(filtered, {
    searchFn: (i, q) => [i.name, i.phone, i.email, i.qualification, ...i.subjects].some((v) => v?.toLowerCase().includes(q)),
    sortFns: { name: (i) => i.name, contract: (i) => i.contractEnd, salary: (i) => i.salary, batches: (i) => batches.filter((b) => b.instructorId === i.id).length },
    initialSort: { key: 'name', dir: 'asc' },
  });

  const expiring = instructors.filter((i) => i.status !== 'Contract Ended' && i.contractEnd && diffDays(today, i.contractEnd) <= 15);

  const columns = [
    {
      key: 'name',
      header: 'Instructor',
      sortable: true,
      render: (i) => (
        <div className="flex items-center gap-3">
          <Avatar name={i.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-800">{i.name}</p>
            <p className="truncate text-xs text-slate-500">{i.qualification || '—'}</p>
          </div>
        </div>
      ),
    },
    { key: 'subjects', header: 'Subjects', render: (i) => <div className="flex flex-wrap gap-1">{i.subjects.map((s) => <Badge key={s} tone="sky">{s}</Badge>)}</div> },
    { key: 'contact', header: 'Contact', hideOnMobile: true, render: (i) => <div className="text-[13px]"><p>{i.phone}</p><p className="text-xs text-slate-400">{i.email || '—'}</p></div> },
    { key: 'experience', header: 'Experience', hideOnMobile: true, render: (i) => i.experience || '—' },
    { key: 'batches', header: 'Batches', sortable: true, render: (i) => <span className="font-medium">{batches.filter((b) => b.instructorId === i.id).length}</span> },
    { key: 'salary', header: 'Salary', sortable: true, render: (i) => <div><p className="font-medium text-slate-800">{salaryText(i)}</p><p className="text-xs text-slate-400">{i.salaryType}</p></div> },
    { key: 'contract', header: 'Contract', sortable: true, render: (i) => contractBadge(i, today) },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (i) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="icon-sm" variant="ghost" title="Record salary" onClick={() => actions.openSalaryForm(i)}>
            <Banknote className="h-4 w-4" />
          </Button>
          <Button size="icon-sm" variant="ghost" title="View profile" onClick={() => navigate(`/instructors/${i.id}`)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button size="icon-sm" variant="ghost" title="Edit" onClick={() => actions.openInstructorForm(i)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="icon-sm" variant="ghost" title="Delete" className="hover:bg-rose-50 hover:text-rose-600" onClick={() => setToDelete(i)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const doExport = () => {
    exportCSV(`instructors-${today}`, [
      { header: 'Name', value: (i) => i.name },
      { header: 'Subjects', value: (i) => i.subjects.join(' | ') },
      { header: 'Phone', value: (i) => i.phone },
      { header: 'Email', value: (i) => i.email },
      { header: 'Experience', value: (i) => i.experience },
      { header: 'Qualification', value: (i) => i.qualification },
      { header: 'Salary Type', value: (i) => i.salaryType },
      { header: 'Salary', value: (i) => i.salary },
      { header: 'Contract Start', value: (i) => i.contractStart },
      { header: 'Contract End', value: (i) => i.contractEnd },
      { header: 'Renewal Date', value: (i) => i.contractRenewalDate },
      { header: 'Batches', value: (i) => batches.filter((b) => b.instructorId === i.id).map((b) => b.code).join(' | ') },
      { header: 'Status', value: (i) => i.status },
    ], controls.allRows);
    toast.success('Export ready', `${controls.total} instructor record(s) downloaded.`);
  };

  return (
    <div>
      <PageHeader
        title="Instructors"
        subtitle="Teaching staff, contracts, schedules and salary payments"
        actions={
          <>
            <Button variant="outline" icon={Download} onClick={doExport} disabled={!controls.total}>
              Export CSV
            </Button>
            <Button icon={UserPlus} onClick={() => actions.openInstructorForm()}>
              Add Instructor
            </Button>
          </>
        }
      />

      {expiring.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <BellRing className="h-5 w-5" />
          </span>
          <div className="flex-1 text-[13px] text-amber-900">
            <p className="font-semibold">Contract renewal reminder</p>
            <p>
              {expiring.map((i) => `${i.name} (${diffDays(today, i.contractEnd) < 0 ? 'expired' : `${diffDays(today, i.contractEnd)} days left`})`).join(', ')} — please review and renew.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate(`/instructors/${expiring[0].id}`)}>
            Review
          </Button>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total instructors" value={instructors.length} icon={Users} accent="navy" />
        <StatCard label="Active" value={instructors.filter((i) => i.status === 'Active').length} icon={UserCheck} accent="green" onClick={() => setFilters((f) => ({ ...f, status: 'Active' }))} />
        <StatCard label="On leave" value={instructors.filter((i) => i.status === 'On Leave').length} icon={UserSquare2} accent="orange" onClick={() => setFilters((f) => ({ ...f, status: 'On Leave' }))} />
        <StatCard label="Contracts expiring (15 days)" value={expiring.length} icon={BellRing} accent="red" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput value={controls.query} onChange={controls.setQuery} placeholder="Search name, subject, phone…" className="lg:w-80" />
          <div className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-3">
            <FilterSelect value={filters.subject} onChange={setFilter('subject')} options={settings.subjects} placeholder="All subjects" />
            <FilterSelect value={filters.status} onChange={setFilter('status')} options={INSTRUCTOR_STATUSES} placeholder="All statuses" />
            <FilterSelect value={filters.salaryType} onChange={setFilter('salaryType')} options={SALARY_TYPES} placeholder="All salary types" />
          </div>
          {Object.values(filters).some(Boolean) && (
            <Button variant="ghost" size="sm" icon={FilterX} onClick={() => setFilters({ subject: '', status: '', salaryType: '' })}>
              Clear
            </Button>
          )}
        </div>
        <DataTable
          columns={columns}
          rows={controls.rows}
          controls={controls}
          onRowClick={(i) => navigate(`/instructors/${i.id}`)}
          empty={instructors.length === 0 ? <EmptyState icon={UserSquare2} title="No instructors yet" action={<Button icon={UserPlus} onClick={() => actions.openInstructorForm()}>Add Instructor</Button>} /> : undefined}
        />
      </Card>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          deleteInstructor(toDelete.id);
          toast.success('Instructor deleted', `${toDelete.name} was removed. Their batches are now unassigned.`);
        }}
        title="Delete instructor?"
        message={toDelete && `${toDelete.name} will be removed. ${batches.filter((b) => b.instructorId === toDelete.id).length} batch(es) will become unassigned. Salary expenses already recorded are kept.`}
      />
    </div>
  );
}
