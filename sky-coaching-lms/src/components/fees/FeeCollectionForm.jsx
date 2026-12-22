import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CalendarClock, CheckCircle2, Wallet } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Badge, StatusBadge } from '../ui/Badge';
import { Field, Input, Select, Textarea } from '../ui/FormField';
import { InfoRow, SectionTitle } from '../ui/misc';
import StudentPicker from './StudentPicker';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, todayISO } from '../../utils/date';
import { cn, formatPKR } from '../../utils/format';
import { MONTHLY_FEE, netMonthlyFee, nextDueAfterPayment, PAYMENT_MODES, PAYMENT_TYPES, paymentPeriodOptions } from '../../utils/fees';

export default function FeeCollectionForm({ open, onClose, initialStudentId, initialPeriod, onSaved }) {
  const { students, batches, payments, settings, feeSummaries, addPayment } = useData();
  const toast = useToast();
  const [studentId, setStudentId] = useState('');
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    defaultValues: { type: MONTHLY_FEE, period: '', date: todayISO(), mode: 'Cash', amountDue: 0, amountPaid: 0, remarks: '' },
  });

  useEffect(() => {
    if (!open) return;
    setStudentId(initialStudentId || '');
    reset({ type: MONTHLY_FEE, period: initialPeriod || '', date: todayISO(), mode: 'Cash', amountDue: 0, amountPaid: 0, remarks: '' });
  }, [open, initialStudentId, initialPeriod, reset]);

  const student = students.find((s) => s.id === studentId);
  const summary = student ? feeSummaries[student.id] : null;
  const [type, period, amountDue, amountPaid] = watch(['type', 'period', 'amountDue', 'amountPaid']);

  const periodOptions = useMemo(() => (student ? paymentPeriodOptions(student, payments, settings) : []), [student, payments, settings]);

  // Pick the oldest open month automatically
  useEffect(() => {
    if (!student || type !== MONTHLY_FEE) return;
    const exists = periodOptions.some((p) => p.key === period);
    if (!exists) setValue('period', periodOptions[0]?.key || '');
  }, [student, type, periodOptions, period, setValue]);

  // Amount due follows the selected student / type / period
  useEffect(() => {
    if (!student) return;
    let due = 0; // other one-time charges are typed in by staff
    if (type === MONTHLY_FEE) due = periodOptions.find((p) => p.key === period)?.balance ?? netMonthlyFee(student);
    else if (type === 'Admission Fee') due = summary?.admissionFeeBalance || 0;
    setValue('amountDue', due);
    setValue('amountPaid', due);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.id, type, period, periodOptions]);

  const remaining = Math.max(0, (Number(amountDue) || 0) - (Number(amountPaid) || 0));
  const selectedPeriod = periodOptions.find((p) => p.key === period);
  const nextDue = student && type === MONTHLY_FEE && period ? nextDueAfterPayment(student, payments, settings, period, remaining) : summary?.nextDueDate;
  const studentBatches = student ? batches.filter((b) => student.batchIds?.includes(b.id)) : [];

  const onSubmit = async (values) => {
    if (!student) {
      toast.error('Select a student first');
      return;
    }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 250));
    const payment = addPayment({
      studentId: student.id,
      type: values.type,
      period: values.type === MONTHLY_FEE ? values.period : null,
      amountDue: values.type === MONTHLY_FEE ? selectedPeriod?.due ?? Number(values.amountDue) : Number(values.amountDue),
      balanceBefore: Number(values.amountDue),
      amountPaid: Number(values.amountPaid),
      date: values.date,
      mode: values.mode,
      remarks: values.remarks.trim(),
      nextDueDate: nextDue || '',
    });
    setSaving(false);
    toast.success('Payment recorded', `${payment.receiptNo} · ${formatPKR(values.amountPaid)} received from ${student.name}`);
    onClose();
    onSaved?.(payment);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={Wallet}
      title="Collect Fee"
      subtitle="A receipt number is generated automatically"
      closeOnBackdrop={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="fee-form" variant="success" icon={CheckCircle2} loading={saving} disabled={!student}>
            Save & generate receipt
          </Button>
        </>
      }
    >
      <form id="fee-form" onSubmit={handleSubmit(onSubmit, () => toast.error('Please fix the highlighted fields'))} className="space-y-5" noValidate>
        <Field label="Student" required>
          <StudentPicker students={students.filter((s) => s.status === 'Active' || s.id === studentId)} value={studentId} onChange={setStudentId} feeSummaries={feeSummaries} />
        </Field>

        {student && (
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="Class" value={student.className} />
              <InfoRow label="Subjects" value={student.subjects.join(', ')} />
              <InfoRow label="Batch(es)" value={studentBatches.map((b) => b.code).join(', ') || 'Not assigned'} />
            </dl>
            <dl className="divide-y divide-slate-100">
              <InfoRow label="Monthly fee" value={formatPKR(netMonthlyFee(student))} />
              <InfoRow label="Outstanding" value={<span className={summary.balance ? 'text-rose-600' : 'text-emerald-700'}>{formatPKR(summary.balance)}</span>} />
              <InfoRow label="Fee status" value={<StatusBadge status={summary.status} />} />
            </dl>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Payment type">
            <Select options={PAYMENT_TYPES} disabled={!student} {...register('type')} />
          </Field>
          {type === MONTHLY_FEE ? (
            <Field label="Month / period paid for" required error={errors.period?.message}>
              <Select
                disabled={!student}
                error={errors.period}
                placeholder={periodOptions.length ? undefined : 'No dues'}
                options={periodOptions.map((p) => ({ value: p.key, label: `${p.label} — due ${formatDate(p.dueDate, { short: true })}${p.paid ? ` (bal. ${formatPKR(p.balance)})` : ''}` }))}
                {...register('period', { validate: (v) => type !== MONTHLY_FEE || Boolean(v) || 'Select a period' })}
              />
            </Field>
          ) : (
            <Field label="Payment date" required error={errors.date?.message}>
              <Input type="date" error={errors.date} {...register('date', { required: 'Payment date is required' })} />
            </Field>
          )}
          {type === MONTHLY_FEE && (
            <Field label="Payment date" required error={errors.date?.message}>
              <Input type="date" error={errors.date} {...register('date', { required: 'Payment date is required', validate: (v) => v <= todayISO() || 'Date cannot be in the future' })} />
            </Field>
          )}
          <Field label="Payment mode">
            <Select options={PAYMENT_MODES} {...register('mode')} />
          </Field>
          <Field label="Amount due (PKR)" error={errors.amountDue?.message} hint={type === MONTHLY_FEE && selectedPeriod?.paid ? `${formatPKR(selectedPeriod.paid)} already paid for ${selectedPeriod.label}` : undefined}>
            <Input
              type="number"
              min="0"
              prefix="Rs"
              readOnly={type === MONTHLY_FEE || type === 'Admission Fee'}
              className={cn((type === MONTHLY_FEE || type === 'Admission Fee') && 'bg-slate-50')}
              error={errors.amountDue}
              {...register('amountDue', { valueAsNumber: true, validate: (v) => v > 0 || 'Nothing is due for this selection' })}
            />
          </Field>
          <Field label="Amount paid (PKR)" required error={errors.amountPaid?.message}>
            <Input
              type="number"
              min="0"
              prefix="Rs"
              error={errors.amountPaid}
              {...register('amountPaid', {
                valueAsNumber: true,
                validate: (v) => {
                  if (!(v > 0)) return 'Enter the amount received';
                  if (v > Number(amountDue)) return `Cannot exceed amount due (${formatPKR(amountDue)})`;
                  return true;
                },
              })}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className={cn('rounded-xl border px-4 py-3', remaining > 0 ? 'border-amber-200 bg-amber-50' : 'border-emerald-200 bg-emerald-50')}>
            <p className="text-xs font-medium text-slate-500">Remaining balance</p>
            <p className={cn('mt-0.5 text-lg font-semibold', remaining > 0 ? 'text-amber-700' : 'text-emerald-700')}>{formatPKR(remaining)}</p>
            <p className="text-xs text-slate-500">{remaining > 0 ? 'Recorded as a partial payment' : 'Fully paid'}</p>
          </div>
          <div className="rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CalendarClock className="h-3.5 w-3.5" /> Next due date
            </p>
            <p className="mt-0.5 text-lg font-semibold text-brand-900">{nextDue ? formatDate(nextDue) : '—'}</p>
            <p className="text-xs text-slate-500">{settings.dueMode === 'fixed' ? `Fixed day ${settings.dueDay} of each month` : 'Admission date + 1 month'}</p>
          </div>
        </div>

        <Field label="Remarks">
          <Textarea rows={2} placeholder="e.g. Discount applied, late payment, balance next week" {...register('remarks')} />
        </Field>
        {type !== MONTHLY_FEE && <Badge tone="violet">One-time charge — not part of the monthly fee ledger</Badge>}
        <SectionTitle className="sr-only">End</SectionTitle>
      </form>
    </Modal>
  );
}
