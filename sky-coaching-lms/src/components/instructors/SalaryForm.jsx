import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { Banknote, CheckCircle2, Info } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/FormField';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { addMonths, monthKey, monthLabel, todayISO } from '../../utils/date';
import { formatPKR } from '../../utils/format';
import { netMonthlyFee } from '../../utils/fees';

/**
 * Records a salary payment. It is saved ONCE as an "Instructor Salary" expense,
 * so it automatically shows in Expenses — no double entry.
 */
export default function SalaryForm({ open, onClose, instructor }) {
  const { expenses, batches, students, addExpense } = useData();
  const toast = useToast();
  const lastMonth = monthKey(addMonths(todayISO(), -1));
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    defaultValues: { month: lastMonth, classes: 24, amount: 0, date: todayISO(), mode: 'Bank', remarks: '' },
  });

  // Fee pool for percentage-based instructors = net monthly fees of active students in their batches
  const feePool = useMemo(() => {
    if (!instructor) return 0;
    const myBatches = batches.filter((b) => b.instructorId === instructor.id);
    return myBatches.reduce((sum, b) => {
      const enrolled = students.filter((s) => s.status === 'Active' && s.batchIds?.includes(b.id));
      return sum + enrolled.reduce((s2, st) => s2 + netMonthlyFee(st) / Math.max(1, st.batchIds.length), 0);
    }, 0);
  }, [instructor, batches, students]);

  const classes = watch('classes');
  const month = watch('month');

  const suggested = useMemo(() => {
    if (!instructor) return 0;
    if (instructor.salaryType === 'Per Class') return Math.round(instructor.salary * (Number(classes) || 0));
    if (instructor.salaryType === 'Percentage') return Math.round((feePool * instructor.salary) / 100);
    return instructor.salary;
  }, [instructor, classes, feePool]);

  useEffect(() => {
    if (!open || !instructor) return;
    // default to last month, or this month if last month's salary is already recorded
    const paid = (m) => expenses.some((e) => e.instructorId === instructor.id && e.salaryMonth === m);
    const thisMonth = monthKey(todayISO());
    const month = paid(lastMonth) && !paid(thisMonth) ? thisMonth : lastMonth;
    reset({ month, classes: 24, amount: 0, date: todayISO(), mode: 'Bank', remarks: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, instructor?.id, reset, lastMonth]);

  useEffect(() => {
    if (open) setValue('amount', suggested);
  }, [suggested, open, setValue]);

  if (!instructor) return null;
  const duplicate = expenses.find((e) => e.instructorId === instructor.id && e.salaryMonth === month);

  const onSubmit = (v) => {
    if (duplicate) {
      toast.error('Already paid', `Salary for ${monthLabel(v.month)} was already recorded on ${duplicate.date}.`);
      return;
    }
    const note = instructor.salaryType === 'Per Class' ? ` · ${v.classes} classes` : instructor.salaryType === 'Percentage' ? ` · ${instructor.salary}% of batch fee` : '';
    addExpense({
      category: 'Instructor Salary',
      description: `Salary — ${instructor.name} (${monthLabel(v.month)})${note}${v.remarks ? ` — ${v.remarks}` : ''}`,
      amount: Number(v.amount),
      date: v.date,
      mode: v.mode,
      attachment: null,
      instructorId: instructor.id,
      salaryMonth: v.month,
    });
    toast.success('Salary recorded', `${formatPKR(v.amount)} paid to ${instructor.name}. Added to Expenses automatically.`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Banknote}
      title="Record Salary Payment"
      subtitle={`${instructor.name} · ${instructor.salaryType}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="salary-form" variant="success" icon={CheckCircle2} disabled={Boolean(duplicate)}>
            Record payment
          </Button>
        </>
      }
    >
      <form id="salary-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Salary month" required error={errors.month?.message || (duplicate && `Already paid for ${monthLabel(month)}`)}>
            <Input type="month" error={errors.month || duplicate} {...register('month', { required: 'Select the month' })} />
          </Field>
          <Field label="Payment date" required error={errors.date?.message}>
            <Input type="date" error={errors.date} {...register('date', { required: 'Required' })} />
          </Field>
          {instructor.salaryType === 'Per Class' && (
            <Field label="Classes taken" hint={`${formatPKR(instructor.salary)} per class`}>
              <Input type="number" min="0" {...register('classes', { valueAsNumber: true })} />
            </Field>
          )}
          <Field
            label="Amount (PKR)"
            required
            error={errors.amount?.message}
            hint={instructor.salaryType === 'Percentage' ? `${instructor.salary}% of ${formatPKR(feePool)} monthly batch fee` : `Suggested: ${formatPKR(suggested)}`}
          >
            <Input type="number" min="0" prefix="Rs" error={errors.amount} {...register('amount', { valueAsNumber: true, validate: (v) => v > 0 || 'Enter the amount paid' })} />
          </Field>
          <Field label="Payment mode">
            <Select options={['Cash', 'Bank', 'Online']} {...register('mode')} />
          </Field>
        </div>
        <Field label="Remarks">
          <Textarea rows={2} placeholder="Optional note" {...register('remarks')} />
        </Field>
        <p className="flex items-start gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-xs text-brand-800">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          This payment is saved once as an “Instructor Salary” expense, so it appears in Expenses and Net Income automatically.
        </p>
      </form>
    </Modal>
  );
}
