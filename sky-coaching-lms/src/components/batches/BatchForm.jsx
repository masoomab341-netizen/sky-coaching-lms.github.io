import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { AlertTriangle, CalendarPlus, CheckCircle2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { ChipGroup } from '../ui/MultiSelect';
import { Field, Input, Select } from '../ui/FormField';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { timeToMinutes, WEEK_DAYS } from '../../utils/date';
import { batchTimeLabel, findInstructorClash } from '../../utils/schedule';

const PRESETS = [
  { label: 'Mon / Wed / Fri', days: ['Mon', 'Wed', 'Fri'] },
  { label: 'Tue / Thu / Sat', days: ['Tue', 'Thu', 'Sat'] },
  { label: 'Mon – Fri', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
  { label: 'Weekend', days: ['Sat', 'Sun'] },
];

const ABBR = { Mathematics: 'MATH', Physics: 'PHY', Chemistry: 'CHEM', Biology: 'BIO', English: 'ENG', 'Computer Science': 'CS', Urdu: 'URDU' };
const CLASS_ABBR = { '9th': '9', '10th': '10', '1st Year': 'FSC1', '2nd Year': 'FSC2', 'O-Level': 'OL', 'A-Level': 'AL' };

const empty = { className: '', subject: '', code: '', name: '', days: [], startTime: '15:00', endTime: '16:00', instructorId: '', room: '', capacity: 15 };

export default function BatchForm({ open, onClose, batch, onSaved }) {
  const { settings, batches, instructors, batchInfo, addBatch, updateBatch } = useData();
  const toast = useToast();
  const isEdit = Boolean(batch);
  const [codeTouched, setCodeTouched] = useState(false);
  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm({ defaultValues: empty });

  useEffect(() => {
    if (!open) return;
    reset(batch ? { ...empty, ...batch } : empty);
    setCodeTouched(Boolean(batch));
  }, [open, batch, reset]);

  const values = watch();
  const filled = batch ? batchInfo[batch.id]?.filled || 0 : 0;

  // Suggest a batch code like PHY-9-B
  useEffect(() => {
    if (codeTouched || !values.className || !values.subject) return;
    const base = `${ABBR[values.subject] || values.subject.slice(0, 4).toUpperCase()}-${CLASS_ABBR[values.className] || values.className.replace(/\s+/g, '').toUpperCase()}`;
    let letter = 65;
    while (batches.some((b) => b.code === `${base}-${String.fromCharCode(letter)}`)) letter += 1;
    setValue('code', `${base}-${String.fromCharCode(letter)}`);
  }, [values.className, values.subject, codeTouched, batches, setValue]);

  const clash = useMemo(() => findInstructorClash({ ...values, id: batch?.id || '__new__' }, batches), [values, batches, batch]);
  const teachers = instructors.filter((i) => i.status !== 'Contract Ended');
  const sorted = [...teachers].sort((a, b) => Number(b.subjects.includes(values.subject)) - Number(a.subjects.includes(values.subject)));

  const onSubmit = (v) => {
    if (clash) {
      toast.error('Instructor clash', `${instructors.find((i) => i.id === v.instructorId)?.name} already teaches ${clash.code} at that time.`);
      return;
    }
    const record = { ...v, code: v.code.trim().toUpperCase(), name: v.name.trim(), capacity: Number(v.capacity) };
    if (isEdit) {
      updateBatch(batch.id, record);
      toast.success('Batch updated', `${record.code} has been saved. Timetable updated.`);
    } else {
      addBatch(record);
      toast.success('Batch created', `${record.code} added to the timetable.`);
    }
    onSaved?.();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={CalendarPlus}
      title={isEdit ? `Edit Batch — ${batch.code}` : 'Create Batch'}
      subtitle="Seats filled and availability are calculated automatically"
      closeOnBackdrop={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="batch-form" icon={CheckCircle2}>
            {isEdit ? 'Save changes' : 'Create batch'}
          </Button>
        </>
      }
    >
      <form id="batch-form" onSubmit={handleSubmit(onSubmit, () => toast.error('Please fix the highlighted fields'))} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class" required error={errors.className?.message}>
            <Select placeholder="Select class" options={settings.classes} error={errors.className} {...register('className', { required: 'Select a class' })} />
          </Field>
          <Field label="Subject" required error={errors.subject?.message}>
            <Select placeholder="Select subject" options={settings.subjects} error={errors.subject} {...register('subject', { required: 'Select a subject' })} />
          </Field>
          <Field label="Batch code" required error={errors.code?.message} hint="Auto-suggested — you can change it">
            <Input
              placeholder="e.g. PHY-9-A"
              error={errors.code}
              {...register('code', {
                required: 'Batch code is required',
                onChange: () => setCodeTouched(true),
                validate: (v) => !batches.some((b) => b.code.toLowerCase() === v.trim().toLowerCase() && b.id !== batch?.id) || 'This code is already used',
              })}
            />
          </Field>
          <Field label="Batch name" required error={errors.name?.message}>
            <Input placeholder="e.g. Morning-A, Evening-B" error={errors.name} {...register('name', { required: 'Batch name is required' })} />
          </Field>
        </div>

        <Field label="Days" required error={errors.days?.message}>
          <Controller name="days" control={control} rules={{ validate: (v) => v.length > 0 || 'Select at least one day' }} render={({ field }) => <ChipGroup value={field.value} onChange={field.onChange} options={WEEK_DAYS} error={errors.days} />} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.label} type="button" onClick={() => setValue('days', p.days, { shouldValidate: true })} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-800">
                {p.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Start time" required error={errors.startTime?.message}>
            <Input type="time" error={errors.startTime} {...register('startTime', { required: 'Required' })} />
          </Field>
          <Field label="End time" required error={errors.endTime?.message}>
            <Input type="time" error={errors.endTime} {...register('endTime', { required: 'Required', validate: (v) => timeToMinutes(v) > timeToMinutes(watch('startTime')) || 'Must be after start time' })} />
          </Field>
          <Field label="Seat capacity" required error={errors.capacity?.message} hint={isEdit ? `${filled} seat(s) currently filled` : undefined}>
            <Input
              type="number"
              min="1"
              error={errors.capacity}
              {...register('capacity', { valueAsNumber: true, validate: (v) => (v >= 1 ? (v >= filled ? true : `Cannot be less than ${filled} enrolled students`) : 'At least 1 seat') })}
            />
          </Field>
          <Field label="Assigned instructor" className="sm:col-span-2">
            <Select placeholder="— Not assigned —" error={clash} {...register('instructorId')}>
              {sorted.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.subjects.join(', ')}){values.subject && !i.subjects.includes(values.subject) ? ' — different subject' : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Room / location">
            <Input list="room-options" placeholder="e.g. Room 1" {...register('room')} />
            <datalist id="room-options">
              {(settings.rooms || []).map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </Field>
        </div>

        {clash && (
          <div className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <span className="font-semibold">Instructor clash:</span> this instructor already teaches <span className="font-semibold">{clash.code}</span> on {clash.days.filter((d) => values.days.includes(d)).join(', ')} at {batchTimeLabel(clash)}. Choose another time or instructor.
            </p>
          </div>
        )}
      </form>
    </Modal>
  );
}
