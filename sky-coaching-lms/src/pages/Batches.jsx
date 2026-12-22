import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, CalendarPlus, Clock, DoorClosed, DoorOpen, FilterX, LayoutGrid, MapPin, Pencil, Table2, Trash2, User, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useActions } from '../context/ActionsContext';
import { useToast } from '../context/ToastContext';
import { useTableControls } from '../hooks/useTableControls';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import DataTable from '../components/ui/DataTable';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import StatCard from '../components/ui/StatCard';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { FilterSelect } from '../components/ui/FormField';
import { Avatar, InfoRow, PageHeader, ProgressBar, SearchInput, Tabs } from '../components/ui/misc';
import WeeklyTimetable from '../components/batches/WeeklyTimetable';
import { batchTimeLabel, BATCH_STATUS, STATUS_COLORS, subjectColor } from '../utils/schedule';
import { cn } from '../utils/format';

export default function Batches() {
  const { batches, students, instructors, settings, batchInfo, updateBatch, deleteBatch } = useData();
  const actions = useActions();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'timetable' ? 'timetable' : 'batches';
  const [view, setView] = useState('cards');
  const [colorBy, setColorBy] = useState('subject');
  const [filters, setFilters] = useState({ className: '', subject: '', status: '', instructorId: '' });
  const [toDelete, setToDelete] = useState(null);
  const [selected, setSelected] = useState(null);

  const setFilter = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }));
  const insName = (id) => instructors.find((i) => i.id === id)?.name || 'Unassigned';

  const filtered = useMemo(
    () =>
      batches.filter(
        (b) =>
          (!filters.className || b.className === filters.className) &&
          (!filters.subject || b.subject === filters.subject) &&
          (!filters.status || batchInfo[b.id]?.status === filters.status) &&
          (!filters.instructorId || b.instructorId === filters.instructorId),
      ),
    [batches, filters, batchInfo],
  );

  const controls = useTableControls(filtered, {
    searchFn: (b, q) => [b.code, b.name, b.subject, b.className, b.room, insName(b.instructorId)].some((v) => v?.toLowerCase().includes(q)),
    sortFns: { code: (b) => b.code, className: (b) => settings.classes.indexOf(b.className), subject: (b) => b.subject, time: (b) => b.startTime, filled: (b) => batchInfo[b.id]?.ratio },
    initialSort: { key: 'className', dir: 'asc' },
    pageSize: 12,
  });

  useEffect(() => {
    const s = params.get('search');
    if (s) controls.setQuery(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totals = useMemo(() => {
    const cap = batches.reduce((s, b) => s + (Number(b.capacity) || 0), 0);
    const filled = batches.reduce((s, b) => s + (batchInfo[b.id]?.filled || 0), 0);
    return { cap, filled, full: batches.filter((b) => [BATCH_STATUS.FULL, BATCH_STATUS.CLOSED].includes(batchInfo[b.id]?.status)).length };
  }, [batches, batchInfo]);

  const toggleClosed = (b) => {
    updateBatch(b.id, { closed: !b.closed });
    toast.success(b.closed ? 'Batch reopened' : 'Batch closed', b.closed ? `${b.code} is open for new admissions again.` : `${b.code} will no longer accept new admissions.`);
  };

  const hasFilters = Object.values(filters).some(Boolean) || controls.query;
  const clearFilters = () => {
    setFilters({ className: '', subject: '', status: '', instructorId: '' });
    controls.setQuery('');
  };

  const columns = [
    { key: 'code', header: 'Batch', sortable: true, render: (b) => <div><p className="font-semibold text-slate-800">{b.code}</p><p className="text-xs text-slate-500">{b.name}</p></div> },
    { key: 'className', header: 'Class', sortable: true },
    { key: 'subject', header: 'Subject', sortable: true },
    { key: 'time', header: 'Days & Time', sortable: true, render: (b) => <div className="text-[13px]"><p>{b.days.join(', ')}</p><p className="text-xs text-slate-500">{batchTimeLabel(b)}</p></div> },
    { key: 'instructor', header: 'Instructor', hideOnMobile: true, render: (b) => insName(b.instructorId) },
    { key: 'room', header: 'Room', hideOnMobile: true, render: (b) => b.room || '—' },
    {
      key: 'filled',
      header: 'Seats',
      sortable: true,
      render: (b) => {
        const i = batchInfo[b.id];
        return (
          <div className="w-32">
            <p className="mb-1 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">{i.filled}</span>/{i.capacity} · {i.available} free
            </p>
            <ProgressBar value={i.ratio * 100} height="h-1.5" />
          </div>
        );
      },
    },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={batchInfo[b.id].status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (b) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="icon-sm" variant="ghost" title={b.closed ? 'Reopen for admissions' : 'Close for admissions'} onClick={() => toggleClosed(b)}>
            {b.closed ? <DoorOpen className="h-4 w-4" /> : <DoorClosed className="h-4 w-4" />}
          </Button>
          <Button size="icon-sm" variant="ghost" title="Edit" onClick={() => actions.openBatchForm(b)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="icon-sm" variant="ghost" title="Delete" className="hover:bg-rose-50 hover:text-rose-600" onClick={() => setToDelete(b)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const filterBar = (
    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
      <SearchInput value={controls.query} onChange={controls.setQuery} placeholder="Search code, subject, room, instructor…" className="lg:w-72" />
      <div className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-4">
        <FilterSelect value={filters.className} onChange={setFilter('className')} options={settings.classes} placeholder="All classes" />
        <FilterSelect value={filters.subject} onChange={setFilter('subject')} options={settings.subjects} placeholder="All subjects" />
        <FilterSelect value={filters.status} onChange={setFilter('status')} options={Object.values(BATCH_STATUS)} placeholder="Any status" />
        <FilterSelect value={filters.instructorId} onChange={setFilter('instructorId')} options={instructors.map((i) => ({ value: i.id, label: i.name }))} placeholder="All instructors" />
      </div>
      {hasFilters && (
        <Button variant="ghost" size="sm" icon={FilterX} onClick={clearFilters}>
          Clear
        </Button>
      )}
    </div>
  );

  const selectedStudents = selected ? students.filter((s) => s.status === 'Active' && s.batchIds?.includes(selected.id)) : [];

  return (
    <div>
      <PageHeader
        title="Batches & Timetable"
        subtitle="Create class slots, track seats and avoid timing clashes"
        actions={
          <Button icon={CalendarPlus} onClick={() => actions.openBatchForm()}>
            Create Batch
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total batches" value={batches.length} icon={CalendarDays} accent="navy" />
        <StatCard label="Seats filled" value={`${totals.filled} / ${totals.cap}`} icon={Users} accent="sky" hint={`${totals.cap ? Math.round((totals.filled / totals.cap) * 100) : 0}% overall occupancy`} />
        <StatCard label="Available seats" value={totals.cap - totals.filled} icon={DoorOpen} accent="green" />
        <StatCard label="Full / closed batches" value={totals.full} icon={DoorClosed} accent="red" onClick={() => setFilters((f) => ({ ...f, status: BATCH_STATUS.FULL }))} />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4">
          <Tabs
            value={tab}
            onChange={(v) => setParams(v === 'timetable' ? { tab: 'timetable' } : {})}
            tabs={[
              { value: 'batches', label: 'All batches', icon: LayoutGrid, count: batches.length },
              { value: 'timetable', label: 'Weekly timetable', icon: CalendarDays },
            ]}
          />
          <div className="flex items-center gap-2 py-2">
            {tab === 'batches' ? (
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5">
                {[
                  ['cards', LayoutGrid],
                  ['table', Table2],
                ].map(([v, Icon]) => (
                  <button key={v} type="button" onClick={() => setView(v)} className={cn('rounded-md p-1.5', view === v ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-100')} aria-label={`${v} view`}>
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-xs font-medium">
                {[
                  ['subject', 'Colour by subject'],
                  ['status', 'Colour by availability'],
                ].map(([v, label]) => (
                  <button key={v} type="button" onClick={() => setColorBy(v)} className={cn('rounded-md px-2.5 py-1.5', colorBy === v ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100')}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {filterBar}

        {tab === 'timetable' ? (
          <div className="p-4">
            <div className="mb-3 flex flex-wrap gap-3 text-xs text-slate-600">
              {colorBy === 'subject'
                ? [...new Set(controls.allRows.map((b) => b.subject))].map((s) => (
                    <span key={s} className="flex items-center gap-1.5">
                      <span className={cn('h-2.5 w-2.5 rounded-full', subjectColor(s, settings.subjects).dot)} />
                      {s}
                    </span>
                  ))
                : Object.values(BATCH_STATUS).map((s) => (
                    <span key={s} className="flex items-center gap-1.5">
                      <span className={cn('h-2.5 w-2.5 rounded-full', STATUS_COLORS[s].dot)} />
                      {s}
                    </span>
                  ))}
            </div>
            <WeeklyTimetable batches={controls.allRows} instructors={instructors} batchInfo={batchInfo} subjects={settings.subjects} colorBy={colorBy} onSelect={setSelected} />
          </div>
        ) : view === 'table' ? (
          <DataTable columns={columns} rows={controls.rows} controls={controls} onRowClick={setSelected} empty={batches.length === 0 ? <EmptyState icon={CalendarDays} title="No batches yet" message="Create your first batch to build the timetable." action={<Button icon={CalendarPlus} onClick={() => actions.openBatchForm()}>Create Batch</Button>} /> : undefined} />
        ) : (
          <div className="p-4">
            {controls.total === 0 ? (
              <EmptyState icon={CalendarDays} title={batches.length ? 'No batches match your filters' : 'No batches yet'} message={batches.length ? 'Try clearing the filters.' : 'Create your first batch to build the timetable.'} action={!batches.length && <Button icon={CalendarPlus} onClick={() => actions.openBatchForm()}>Create Batch</Button>} />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {controls.allRows.map((b) => {
                  const i = batchInfo[b.id];
                  const c = subjectColor(b.subject, settings.subjects);
                  return (
                    <div key={b.id} className="group rounded-2xl border border-slate-200 bg-surface p-4 transition hover:border-brand-200 hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <button type="button" onClick={() => setSelected(b)} className="min-w-0 text-left">
                          <div className="flex items-center gap-2">
                            <span className={cn('h-2.5 w-2.5 rounded-full', c.dot)} />
                            <p className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-brand-900">{b.code}</p>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {b.name} · {b.className} · {b.subject}
                          </p>
                        </button>
                        <StatusBadge status={i.status} />
                      </div>
                      <div className="mt-4 space-y-1.5 text-[13px] text-slate-600">
                        <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" /> {b.days.join(' · ')}</p>
                        <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-slate-400" /> {batchTimeLabel(b)}</p>
                        <p className="flex items-center gap-2"><User className="h-4 w-4 text-slate-400" /> {insName(b.instructorId)}</p>
                        <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-400" /> {b.room || '—'}</p>
                      </div>
                      <div className="mt-4">
                        <div className="mb-1.5 flex justify-between text-xs">
                          <span className="text-slate-500">
                            <span className="font-semibold text-slate-800">{i.filled}</span> of {i.capacity} seats filled
                          </span>
                          <span className={cn('font-medium', i.available ? 'text-emerald-700' : 'text-rose-600')}>{i.available} available</span>
                        </div>
                        <ProgressBar value={i.ratio * 100} />
                      </div>
                      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                        <Button size="sm" variant="outline" icon={Pencil} onClick={() => actions.openBatchForm(b)}>
                          Edit
                        </Button>
                        <Button size="sm" variant={b.closed ? 'secondary' : 'outline'} icon={b.closed ? DoorOpen : DoorClosed} onClick={() => toggleClosed(b)}>
                          {b.closed ? 'Reopen' : 'Close'}
                        </Button>
                        <Button size="icon-sm" variant="ghost" className="ml-auto hover:bg-rose-50 hover:text-rose-600" onClick={() => setToDelete(b)} aria-label="Delete batch">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Batch details */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.code} · ${selected.name}` : ''}
        subtitle={selected ? `${selected.className} · ${selected.subject}` : ''}
        icon={CalendarDays}
        footer={
          selected && (
            <>
              <Button variant="outline" onClick={() => { toggleClosed(selected); setSelected(null); }}>
                {selected.closed ? 'Reopen batch' : 'Close batch'}
              </Button>
              <Button icon={Pencil} onClick={() => { const b = selected; setSelected(null); actions.openBatchForm(b); }}>
                Edit batch
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="Days" value={selected.days.join(', ')} />
              <InfoRow label="Time" value={batchTimeLabel(selected)} />
              <InfoRow label="Instructor" value={selected.instructorId ? <Link className="text-brand-700 hover:underline" to={`/instructors/${selected.instructorId}`}>{insName(selected.instructorId)}</Link> : 'Unassigned'} />
              <InfoRow label="Room" value={selected.room} />
              <InfoRow label="Seats" value={`${batchInfo[selected.id]?.filled}/${selected.capacity} filled · ${batchInfo[selected.id]?.available} available`} />
              <InfoRow label="Status" value={<StatusBadge status={batchInfo[selected.id]?.status} />} />
            </dl>
            <div>
              <p className="mb-2 text-[13px] font-semibold text-slate-800">Enrolled students ({selectedStudents.length})</p>
              {selectedStudents.length === 0 ? (
                <p className="text-[13px] text-slate-500">No active students in this batch yet.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedStudents.map((s) => (
                    <Link key={s.id} to={`/students/${s.id}`} className="flex items-center gap-2.5 rounded-lg border border-slate-100 px-2.5 py-2 hover:bg-slate-50">
                      <Avatar name={s.name} src={s.photo?.dataUrl} size="xs" />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-slate-800">{s.name}</span>
                        <span className="block text-xs text-slate-500">{s.regNo}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {selected.closed && <Badge tone="gray">Closed for new admissions</Badge>}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          deleteBatch(toDelete.id);
          toast.success('Batch deleted', `${toDelete.code} was removed from the timetable.`);
        }}
        title="Delete batch?"
        message={
          toDelete && (
            <>
              Delete <span className="font-semibold text-slate-800">{toDelete.code}</span>? {batchInfo[toDelete.id]?.filled ? `${batchInfo[toDelete.id].filled} enrolled student(s) will be unassigned from this batch.` : 'No students are enrolled.'} This cannot be undone.
            </>
          )
        }
      />
    </div>
  );
}
