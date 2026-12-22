import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { AlertTriangle, CalendarCheck2, CheckCircle2, GraduationCap, Info, RotateCcw, Users } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FileUpload from '../ui/FileUpload';
import MultiSelect from '../ui/MultiSelect';
import { Badge, StatusBadge } from '../ui/Badge';
import { Checkbox, Field, Input, Select, Textarea } from '../ui/FormField';
import { SectionTitle } from '../ui/misc';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, todayISO, WEEK_DAYS_FULL } from '../../utils/date';
import { cn, formatPKR, isValidPhone, normalisePhone } from '../../utils/format';
import { firstDueDate, getPeriod, MONTHLY_FEE, netMonthlyFee, PAYMENT_MODES, suggestedMonthlyFee } from '../../utils/fees';
import { batchTimeLabel, BATCH_STATUS, findStudentClashes } from '../../utils/schedule';

const STATUSES = ['Active', 'Inactive', 'Left'];
const phoneRule = (required) => ({
  ...(required ? { required: 'This number is required' } : {}),
  validate: (v) => isValidPhone(v) || 'Use format 03XX-XXXXXXX',
});

function emptyValues(settings) {
  return {
    name: '', fatherName: '', className: '', subjects: [], school: '', mobile: '', whatsapp: '', sameAsMobile: false, parentMobile: '',
    address: '', gender: '', dob: '', photo: null, admissionDate: todayISO(), monthlyFee: 0, admissionFee: settings.defaultAdmissionFee,
    discountType: 'none', discountValue: 0, discountReason: '', status: 'Active',
    collectAdmission: true, collectFirstMonth: false, paymentMode: 'Cash',
  };
}

export default function StudentForm({ open, onClose, student, onSaved }) {
  const { settings, batches, instructors, batchInfo, students, payments, addStudent, updateStudent, addPayment } = useData();
  const toast = useToast();
  const isEdit = Boolean(student);
  const [batchBySubject, setBatchBySubject] = useState({});
  const [feeTouched, setFeeTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm({ defaultValues: emptyValues(settings) });

  // (Re)initialise whenever the modal opens
  useEffect(() => {
    if (!open) return;
    if (student) {
      reset({ ...emptyValues(settings), ...student, collectAdmission: false, collectFirstMonth: false });
      const map = {};
      (student.batchIds || []).forEach((id) => {
        const b = batches.find((x) => x.id === id);
        if (b) map[b.subject] = id;
      });
      setBatchBySubject(map);
      setFeeTouched(true);
    } else {
      reset(emptyValues(settings));
      setBatchBySubject({});
      setFeeTouched(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, student]);

  const [className, subjects, mobile, sameAsMobile, monthlyFee, discountType, discountValue, admissionDate, status] = watch(['className', 'subjects', 'mobile', 'sameAsMobile', 'monthlyFee', 'discountType', 'discountValue', 'admissionDate', 'status']);

  // WhatsApp = mobile when the checkbox is ticked
  useEffect(() => {
    if (sameAsMobile) setValue('whatsapp', mobile, { shouldValidate: true });
  }, [sameAsMobile, mobile, setValue]);

  // Auto-calculate the monthly fee until staff edit it by hand
  const suggestedFee = suggestedMonthlyFee(settings, className, subjects.length);
  useEffect(() => {
    if (!feeTouched) setValue('monthlyFee', suggestedFee);
  }, [suggestedFee, feeTouched, setValue]);

  // Drop batch choices that no longer match the class / subjects
  useEffect(() => {
    setBatchBySubject((prev) => {
      const next = {};
      Object.entries(prev).forEach(([subj, id]) => {
        const b = batches.find((x) => x.id === id);
        if (b && subjects.includes(subj) && b.className === className) next[subj] = id;
      });
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
  }, [className, subjects, batches]);

  const selectedBatchIds = Object.values(batchBySubject).filter(Boolean);
  const clashes = useMemo(() => findStudentClashes(selectedBatchIds, batches), [selectedBatchIds.join(','), batches]); // eslint-disable-line react-hooks/exhaustive-deps

  const net = netMonthlyFee({ monthlyFee, discountType, discountValue });
  const dueDate = firstDueDate(admissionDate || todayISO(), settings);
  const insName = (id) => instructors.find((i) => i.id === id)?.name || 'Unassigned';

  const onSubmit = async (values) => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 250)); // small "saving" state for feedback
    const { collectAdmission, collectFirstMonth, paymentMode, ...rest } = values;    const record = {
      ...rest,
      name: rest.name.trim(),
      fatherName: rest.fatherName.trim(),
      mobile: normalisePhone(rest.mobile),
      whatsapp: normalisePhone(rest.whatsapp),
      parentMobile: normalisePhone(rest.parentMobile),
      monthlyFee: Number(rest.monthlyFee) || 0,
      admissionFee: Number(rest.admissionFee) || 0,
      discountValue: rest.discountType === 'none' ? 0 : Number(rest.discountValue) || 0,
      discountReason: rest.discountType === 'none' ? '' : rest.discountReason,
      batchIds: selectedBatchIds,
    };

    if (isEdit) {
      updateStudent(student.id, record);
      toast.success('Student updated', `${record.name}'s profile has been saved.`);
      onSaved?.(student);
    } else {
      const created = addStudent(record);
      if (collectAdmission && record.admissionFee > 0) {
        addPayment({ studentId: created.id, type: 'Admission Fee', period: null, amountDue: record.admissionFee, amountPaid: record.admissionFee, date: record.admissionDate, mode: paymentMode, remarks: 'Collected at admission', nextDueDate: dueDate });
      }
      if (collectFirstMonth && net > 0) {
        const first = getPeriod(created, 0, settings);
        addPayment({ studentId: created.id, type: MONTHLY_FEE, period: first.key, amountDue: net, amountPaid: net, date: record.admissionDate, mode: paymentMode, remarks: 'First month collected at admission', nextDueDate: getPeriod(created, 1, settings).dueDate });
      }
      toast.success('Admission successful', `${created.name} registered as ${created.regNo}.`);
      onSaved?.(created);
    }
    setSaving(false);
    onClose();
  };

  const onInvalid = () => toast.error('Please fix the highlighted fields', 'Some required information is missing or invalid.');

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      icon={GraduationCap}
      title={isEdit ? `Edit Student — ${student?.regNo}` : 'New Student Admission'}
      subtitle={isEdit ? 'Changes are recorded in the student’s change log' : 'Registration ID is generated automatically when you save'}
      closeOnBackdrop={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="student-form" loading={saving} icon={CheckCircle2}>
            {isEdit ? 'Save changes' : 'Confirm admission'}
          </Button>
        </>
      }
    >
      <form id="student-form" onSubmit={handleSubmit(onSubmit, onInvalid)} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
        <div className="space-y-6">
          {/* Personal */}
          <section>
            <SectionTitle>Personal information</SectionTitle>
            <div className="mb-4">
              <Controller name="photo" control={control} render={({ field }) => <FileUpload mode="photo" value={field.value} onChange={field.onChange} onError={(m) => toast.error('Upload failed', m)} />} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Student name" required error={errors.name?.message}>
                <Input placeholder="e.g. Ali Hassan" error={errors.name} {...register('name', { required: 'Student name is required', minLength: { value: 3, message: 'Name is too short' } })} />
              </Field>
              <Field label="Father name" required error={errors.fatherName?.message}>
                <Input placeholder="e.g. Hassan Mahmood" error={errors.fatherName} {...register('fatherName', { required: 'Father name is required' })} />
              </Field>
              <Field label="Gender">
                <Select placeholder="Select gender" options={['Male', 'Female']} {...register('gender')} />
              </Field>
              <Field label="Date of birth" error={errors.dob?.message}>
                <Input type="date" max={todayISO()} error={errors.dob} {...register('dob', { validate: (v) => !v || v < todayISO() || 'Date of birth must be in the past' })} />
              </Field>
              <Field label="Address" className="sm:col-span-2">
                <Textarea rows={2} placeholder="House no., street, area, city" {...register('address')} />
              </Field>
            </div>
          </section>

          {/* Contact */}
          <section>
            <SectionTitle>Contact details</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Student mobile no." error={errors.mobile?.message}>
                <Input placeholder="03XX-XXXXXXX" inputMode="tel" error={errors.mobile} {...register('mobile', phoneRule(false))} />
              </Field>
              <Field label="WhatsApp no." error={errors.whatsapp?.message}>
                <Input placeholder="03XX-XXXXXXX" inputMode="tel" disabled={sameAsMobile} error={errors.whatsapp} {...register('whatsapp', phoneRule(false))} />
                <Checkbox className="mt-2" label="Same as mobile number" {...register('sameAsMobile')} />
              </Field>
              <Field label="Parent / guardian mobile no." required error={errors.parentMobile?.message} className="sm:col-span-2">
                <Input placeholder="03XX-XXXXXXX" inputMode="tel" error={errors.parentMobile} {...register('parentMobile', phoneRule(true))} />
              </Field>
            </div>
          </section>

          {/* Academic */}
          <section>
            <SectionTitle>Academic information</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Class" required error={errors.className?.message}>
                <Select placeholder="Select class" options={settings.classes} error={errors.className} {...register('className', { required: 'Please select a class' })} />
              </Field>
              <Field label="Subject(s)" required error={errors.subjects?.message}>
                <Controller
                  name="subjects"
                  control={control}
                  rules={{ validate: (v) => v.length > 0 || 'Select at least one subject' }}
                  render={({ field }) => <MultiSelect value={field.value} onChange={field.onChange} options={settings.subjects} placeholder="Select subjects" error={errors.subjects} />}
                />
              </Field>
              <Field label="School / college name" className="sm:col-span-2">
                <Input placeholder="e.g. Adamjee Govt. Science College" {...register('school')} />
              </Field>
            </div>
          </section>

          {/* Batch selection */}
          <section>
            <SectionTitle>Batch / timing</SectionTitle>
            {!className || subjects.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-[13px] text-slate-500">
                <Info className="h-4 w-4 shrink-0" /> Select a class and subject(s) to see matching batches and seat availability.
              </div>
            ) : (
              <div className="space-y-4">
                {subjects.map((subj) => {
                  const options = batches.filter((b) => b.className === className && b.subject === subj);
                  return (
                    <div key={subj}>
                      <p className="mb-2 text-[13px] font-medium text-slate-700">
                        {subj} <span className="font-normal text-slate-400">· {options.length} batch(es) for {className}</span>
                      </p>
                      {options.length === 0 ? (
                        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">No batch exists for {className} {subj} yet. Create one in Batches & Timetable.</p>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {options.map((b) => {
                            const info = batchInfo[b.id];
                            const alreadyIn = student?.batchIds?.includes(b.id) && student.status === 'Active';
                            const blocked = !alreadyIn && (info.status === BATCH_STATUS.FULL || info.status === BATCH_STATUS.CLOSED);
                            const selected = batchBySubject[subj] === b.id;
                            const seatsLeft = info.available + (alreadyIn ? 0 : 0);
                            return (
                              <button
                                key={b.id}
                                type="button"
                                disabled={blocked}
                                onClick={() => setBatchBySubject((p) => ({ ...p, [subj]: selected ? '' : b.id }))}
                                className={cn(
                                  'rounded-xl border p-3 text-left transition',
                                  selected ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-600/15' : 'border-slate-200 bg-surface hover:border-brand-300',
                                  blocked && 'cursor-not-allowed opacity-60 hover:border-slate-200',
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[13px] font-semibold text-slate-800">
                                    {b.code} · {b.name}
                                  </span>
                                  <StatusBadge status={info.status === BATCH_STATUS.FULL || info.status === BATCH_STATUS.CLOSED ? info.status : 'Open'} />
                                </div>
                                <p className="mt-1 text-xs text-slate-500">
                                  {b.days.join(', ')} · {batchTimeLabel(b)}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {insName(b.instructorId)} · {b.room || '—'}
                                </p>
                                <p className={cn('mt-1.5 flex items-center gap-1 text-xs font-medium', seatsLeft > 0 ? 'text-emerald-700' : 'text-rose-600')}>
                                  <Users className="h-3.5 w-3.5" /> {info.filled}/{info.capacity} filled · {seatsLeft > 0 ? `${seatsLeft} seat(s) available` : alreadyIn ? 'Currently enrolled' : 'No seats'}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                {clashes.length > 0 && (
                  <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] text-amber-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Timing clash detected</p>
                      {clashes.map(([a, b]) => (
                        <p key={a.id + b.id} className="text-xs">
                          {a.code} ({a.days.filter((d) => b.days.includes(d)).map((d) => WEEK_DAYS_FULL[d]).join(', ')}, {batchTimeLabel(a)}) overlaps with {b.code} ({batchTimeLabel(b)}).
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right column: admission & fee */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <SectionTitle>Admission</SectionTitle>
            <div className="space-y-4">
              <Field label="Admission date" required error={errors.admissionDate?.message}>
                <Input type="date" error={errors.admissionDate} {...register('admissionDate', { required: 'Admission date is required' })} />
              </Field>
              <Field label="Status">
                <Select options={STATUSES} {...register('status')} />
              </Field>
              {isEdit && status !== 'Active' && student.status === 'Active' && <p className="text-xs text-amber-700">Marking as {status} frees this student’s batch seats and stops new fee dues. History is kept.</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-4">
            <SectionTitle>Fee details</SectionTitle>
            <div className="space-y-4">
              <Field
                label="Monthly fee (PKR)"
                error={errors.monthlyFee?.message}
                hint={className ? `Suggested: ${formatPKR(suggestedFee)} (${formatPKR(settings.feeStructure[className] || settings.defaultSubjectFee)} × ${subjects.length} subject${subjects.length === 1 ? '' : 's'})` : 'Select class & subjects to auto-calculate'}
              >
                <Input
                  type="number"
                  min="0"
                  prefix="Rs"
                  error={errors.monthlyFee}
                  {...register('monthlyFee', { valueAsNumber: true, min: { value: 0, message: 'Fee cannot be negative' }, onChange: () => setFeeTouched(true) })}
                />
                {feeTouched && Number(monthlyFee) !== suggestedFee && className && (
                  <button type="button" onClick={() => { setFeeTouched(false); setValue('monthlyFee', suggestedFee); }} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                    <RotateCcw className="h-3 w-3" /> Reset to suggested fee
                  </button>
                )}
              </Field>
              <Field label="Admission / registration fee (one-time)">
                <Input type="number" min="0" prefix="Rs" {...register('admissionFee', { valueAsNumber: true, min: 0 })} />
              </Field>
              <div className="grid grid-cols-[1fr_110px] gap-2">
                <Field label="Discount">
                  <Select
                    options={[
                      { value: 'none', label: 'No discount' },
                      { value: 'percent', label: 'Percentage (%)' },
                      { value: 'fixed', label: 'Fixed amount (Rs)' },
                    ]}
                    {...register('discountType')}
                  />
                </Field>
                <Field label="Value" error={errors.discountValue?.message}>
                  <Input
                    type="number"
                    min="0"
                    disabled={discountType === 'none'}
                    error={errors.discountValue}
                    {...register('discountValue', {
                      valueAsNumber: true,
                      validate: (v) => {
                        if (discountType === 'percent' && (v < 0 || v > 100)) return '0–100 only';
                        if (discountType === 'fixed' && v > Number(monthlyFee)) return 'More than fee';
                        return true;
                      },
                    })}
                  />
                </Field>
              </div>
              {discountType !== 'none' && (
                <Field label="Discount reason" error={errors.discountReason?.message}>
                  <Input placeholder="e.g. Sibling / merit / staff child" error={errors.discountReason} {...register('discountReason', { validate: (v) => discountType === 'none' || Boolean(v?.trim()) || 'Please give a reason' })} />
                </Field>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-slate-600">Gross monthly fee</span>
              <span className="font-medium text-slate-800">{formatPKR(monthlyFee)}</span>
            </div>
            {discountType !== 'none' && (
              <div className="mt-1.5 flex items-center justify-between text-[13px]">
                <span className="text-slate-600">Discount</span>
                <span className="font-medium text-emerald-700">− {formatPKR((Number(monthlyFee) || 0) - net)}</span>
              </div>
            )}
            <div className="mt-2.5 flex items-center justify-between border-t border-brand-100 pt-2.5">
              <span className="text-[13px] font-semibold text-slate-800">Net monthly fee</span>
              <span className="text-lg font-semibold text-brand-900">{formatPKR(net)}</span>
            </div>
            {!isEdit && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs text-slate-600">
                <CalendarCheck2 className="h-4 w-4 text-brand-700" />
                First fee due on <span className="font-semibold text-slate-900">{formatDate(dueDate)}</span>
              </div>
            )}
            {selectedBatchIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedBatchIds.map((id) => (
                  <Badge key={id} tone="blue">
                    {batches.find((b) => b.id === id)?.code}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {!isEdit && (
            <div className="rounded-2xl border border-slate-200 bg-surface p-4">
              <SectionTitle>Collect payment now (optional)</SectionTitle>
              <div className="space-y-2.5">
                <Checkbox label={`Admission fee received (${formatPKR(watch('admissionFee'))})`} {...register('collectAdmission')} />
                <Checkbox label={`First month fee received (${formatPKR(net)})`} {...register('collectFirstMonth')} />
                <Field label="Payment mode" className="pt-1">
                  <Select options={PAYMENT_MODES} {...register('paymentMode')} />
                </Field>
                <p className="text-xs text-slate-400">Receipts are generated automatically in Fee Management.</p>
              </div>
            </div>
          )}
          {isEdit && payments.some((p) => p.studentId === student.id) && students && (
            <p className="text-xs text-slate-400">Fee history is kept when the monthly fee changes; new dues use the new amount.</p>
          )}
        </aside>
      </form>
    </Modal>
  );
}
