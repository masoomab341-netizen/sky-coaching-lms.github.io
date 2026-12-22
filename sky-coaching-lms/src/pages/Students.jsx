import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Eye, FilterX, GraduationCap, Pencil, Trash2, UserCheck, UserMinus, UserPlus, Users } from 'lucide-react';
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
import { StatusBadge } from '../components/ui/Badge';
import { FilterSelect } from '../components/ui/FormField';
import { Avatar, PageHeader, SearchInput } from '../components/ui/misc';
import { formatDate } from '../utils/date';
import { formatPKR } from '../utils/format';
import { netMonthlyFee } from '../utils/fees';
import { exportCSV } from '../utils/export';

export default function Students() {
  const { students, batches, settings, feeSummaries, deleteStudent } = useData();
  const actions = useActions();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ className: '', subject: '', batchId: '', status: params.get('status') || '', fee: params.get('fee') || '' });
  const [toDelete, setToDelete] = useState(null);

  const setFilter = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }));
  const hasFilters = Object.values(filters).some(Boolean);

  const filtered = useMemo(
    () =>
      students.filter(
        (s) =>
          (!filters.className || s.className === filters.className) &&
          (!filters.subject || s.subjects.includes(filters.subject)) &&
          (!filters.batchId || s.batchIds?.includes(filters.batchId)) &&
          (!filters.status || s.status === filters.status) &&
          (!filters.fee || feeSummaries[s.id]?.status === filters.fee),
      ),
    [students, filters, feeSummaries],
  );

  const controls = useTableControls(filtered, {
    searchFn: (s, q) => [s.name, s.regNo, s.mobile, s.whatsapp, s.parentMobile, s.fatherName].some((v) => v?.toLowerCase().includes(q)),
    sortFns: {
      name: (s) => s.name,
      regNo: (s) => s.regNo,
      className: (s) => settings.classes.indexOf(s.className),
      admissionDate: (s) => s.admissionDate,
      fee: (s) => netMonthlyFee(s),
      feeStatus: (s) => feeSummaries[s.id]?.status,
      status: (s) => s.status,
    },
    initialSort: { key: 'admissionDate', dir: 'desc' },
  });

  const batchCode = (id) => batches.find((b) => b.id === id)?.code;
  const counts = {
    total: students.length,
    active: students.filter((s) => s.status === 'Active').length,
    inactive: students.filter((s) => s.status !== 'Active').length,
    overdue: students.filter((s) => feeSummaries[s.id]?.overdueAmount > 0).length,
  };

  const columns = [
    {
      key: 'name',
      header: 'Student',
      sortable: true,
      render: (s) => (
        <div className="flex items-center gap-3">
          <Avatar name={s.name} src={s.photo?.dataUrl} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-800">{s.name}</p>
            <p className="truncate text-xs text-slate-500">S/O, D/O {s.fatherName}</p>
          </div>
        </div>
      ),
    },
    { key: 'regNo', header: 'Reg. No.', sortable: true, render: (s) => <span className="font-mono text-xs font-medium text-slate-600">{s.regNo}</span> },
    { key: 'className', header: 'Class', sortable: true, render: (s) => <span className="font-medium">{s.className}</span> },
    {
      key: 'subjects',
      header: 'Subjects / Batch',
      hideOnMobile: true,
      render: (s) => (
        <div className="max-w-[220px]">
          <p className="truncate text-[13px]">{s.subjects.join(', ')}</p>
          <p className="truncate text-xs text-slate-400">{s.batchIds?.map(batchCode).filter(Boolean).join(', ') || 'No batch'}</p>
        </div>
      ),
    },
    { key: 'mobile', header: 'Contact', hideOnMobile: true, render: (s) => <div className="text-[13px]"><p>{s.mobile || '—'}</p><p className="text-xs text-slate-400">Parent: {s.parentMobile}</p></div> },
    { key: 'admissionDate', header: 'Admitted', sortable: true, hideOnMobile: true, render: (s) => formatDate(s.admissionDate) },
    { key: 'fee', header: 'Monthly Fee', sortable: true, align: 'right', render: (s) => <span className="font-medium text-slate-800">{formatPKR(netMonthlyFee(s))}</span> },
    { key: 'feeStatus', header: 'Fee Status', sortable: true, render: (s) => <StatusBadge status={feeSummaries[s.id]?.status} /> },
    { key: 'status', header: 'Status', sortable: true, render: (s) => <StatusBadge status={s.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="icon-sm" variant="ghost" title="View profile" onClick={() => navigate(`/students/${s.id}`)} aria-label="View">
            <Eye className="h-4 w-4" />
          </Button>
          <Button size="icon-sm" variant="ghost" title="Edit" onClick={() => actions.openStudentForm(s)} aria-label="Edit">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="icon-sm" variant="ghost" title="Delete" className="hover:bg-rose-50 hover:text-rose-600" onClick={() => setToDelete(s)} aria-label="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const doExport = () => {
    exportCSV(`students-${new Date().toISOString().slice(0, 10)}`, [
      { header: 'Reg No', value: (s) => s.regNo },
      { header: 'Name', value: (s) => s.name },
      { header: 'Father Name', value: (s) => s.fatherName },
      { header: 'Class', value: (s) => s.className },
      { header: 'Subjects', value: (s) => s.subjects.join(' | ') },
      { header: 'Batches', value: (s) => s.batchIds?.map(batchCode).join(' | ') },
      { header: 'Mobile', value: (s) => s.mobile },
      { header: 'Parent Mobile', value: (s) => s.parentMobile },
      { header: 'Admission Date', value: (s) => s.admissionDate },
      { header: 'Monthly Fee (PKR)', value: (s) => netMonthlyFee(s) },
      { header: 'Fee Status', value: (s) => feeSummaries[s.id]?.status },
      { header: 'Outstanding (PKR)', value: (s) => feeSummaries[s.id]?.balance },
      { header: 'Status', value: (s) => s.status },
    ], controls.allRows);
    toast.success('Export ready', `${controls.total} student record(s) downloaded as CSV.`);
  };

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle="Admissions, profiles and fee status of every student"
        actions={
          <>
            <Button variant="outline" icon={Download} onClick={doExport} disabled={!controls.total}>
              Export CSV
            </Button>
            <Button icon={UserPlus} onClick={() => actions.openStudentForm(null, (s) => navigate(`/students/${s.id}`))}>
              New Admission
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total students" value={counts.total} icon={Users} accent="navy" onClick={() => setFilters((f) => ({ ...f, status: '' }))} />
        <StatCard label="Active" value={counts.active} icon={UserCheck} accent="green" onClick={() => setFilters((f) => ({ ...f, status: 'Active' }))} />
        <StatCard label="Inactive / Left" value={counts.inactive} icon={UserMinus} accent="slate" onClick={() => setFilters((f) => ({ ...f, status: 'Inactive' }))} />
        <StatCard label="With overdue fee" value={counts.overdue} icon={GraduationCap} accent="red" onClick={() => setFilters((f) => ({ ...f, fee: 'Overdue' }))} />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
          <SearchInput value={controls.query} onChange={controls.setQuery} placeholder="Search by name, reg. no. or mobile…" className="xl:w-80" />
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <FilterSelect value={filters.className} onChange={setFilter('className')} options={settings.classes} placeholder="All classes" />
            <FilterSelect value={filters.subject} onChange={setFilter('subject')} options={settings.subjects} placeholder="All subjects" />
            <FilterSelect value={filters.batchId} onChange={setFilter('batchId')} options={batches.map((b) => ({ value: b.id, label: `${b.code} (${b.className})` }))} placeholder="All batches" />
            <FilterSelect value={filters.status} onChange={setFilter('status')} options={['Active', 'Inactive', 'Left']} placeholder="All statuses" />
            <FilterSelect value={filters.fee} onChange={setFilter('fee')} options={['Paid', 'Partially Paid', 'Unpaid', 'Overdue']} placeholder="Any fee status" />
          </div>
          {hasFilters && (
            <Button variant="ghost" size="sm" icon={FilterX} onClick={() => setFilters({ className: '', subject: '', batchId: '', status: '', fee: '' })}>
              Clear
            </Button>
          )}
        </div>
        <DataTable
          columns={columns}
          rows={controls.rows}
          controls={controls}
          onRowClick={(s) => navigate(`/students/${s.id}`)}
          empty={
            students.length === 0 ? (
              <EmptyState icon={GraduationCap} title="No students yet" message="Start by admitting your first student." action={<Button icon={UserPlus} onClick={() => actions.openStudentForm()}>New Admission</Button>} />
            ) : undefined
          }
        />
      </Card>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          deleteStudent(toDelete.id);
          toast.success('Student deleted', `${toDelete.name} and their payment records were removed.`);
        }}
        title="Delete student?"
        message={
          <>
            This will permanently delete <span className="font-semibold text-slate-800">{toDelete?.name}</span> ({toDelete?.regNo}) along with their fee payment history, and free their batch seats.
            <br />
            <span className="mt-2 block text-xs text-slate-500">Tip: to keep history, edit the student and set status to “Left” instead.</span>
          </>
        }
      />
    </div>
  );
}
