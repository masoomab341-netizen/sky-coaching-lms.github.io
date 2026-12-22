import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { CheckCircle2, Receipt } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FileUpload from '../ui/FileUpload';
import { Field, Input, Select, Textarea } from '../ui/FormField';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { addMonths, monthKey, todayISO } from '../../utils/date';

export const EXPENSE_MODES = ['Cash', 'Bank', 'Online'];

export default function ExpenseForm({ open, onClose, expense }) {
  const { settings, instructors, expenses, addExpense, updateExpense } = useData();
  const toast = useToast();
  const isEdit = Boolean(expense);
  const defaults = { category: '', description: '', amount: '', date: todayISO(), mode: 'Cash', attachment: null, addedBy: settings.admin.name, instructorId: '', salaryMonth: monthKey(addMonths(todayISO(), -1)) };
  const { register, handleSubmit, control, watch, reset, formState: { errors } } = useForm({ defaultValues: defaults });

  useEffect(() => {
    if (open) reset(expense ? { ...defaults, ...expense, instructorId: expense.instructorId || '', salaryMonth: expense.salaryMonth || defaults.salaryMonth } : defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, expense]);

  const category = watch('category');
  const isSalary = category === 'Instructor Salary';

  const onSubmit = (v) => {
    if (isSalary && v.instructorId) {
      const dup = expenses.find((e) => e.instructorId === v.instructorId && e.salaryMonth === v.salaryMonth && e.id !== expense?.id);
      if (dup) {
        toast.error('Duplicate salary', 'Salary for this instructor and month is already recorded.');
        return;
      }
    }
    const record = {
      ...v,
      description: v.description.trim(),
      amount: Number(v.amount),
      instructorId: isSalary ? v.instructorId || null : null,
      salaryMonth: isSalary && v.instructorId ? v.salaryMonth : null,
    };
    if (isEdit) {
      updateExpense(expense.id, record);
      toast.success('Expense updated');
    } else {
      addExpense(record);
      toast.success('Expense added', 'Totals and net income have been updated.');
    }
    onClose();
  };

  const categories = Array.from(new Set([...(settings.expenseCategories || []), ...(expense?.category ? [expense.category] : [])]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Receipt}
      title={isEdit ? 'Edit Expense' : 'Add Expense'}
      subtitle="Amounts in Pakistani Rupees (PKR)"
      closeOnBackdrop={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" icon={CheckCircle2}>
            {isEdit ? 'Save changes' : 'Add expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit(onSubmit, () => toast.error('Please fix the highlighted fields'))} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Expense category" required error={errors.category?.message}>
            <Select placeholder="Select category" options={categories} error={errors.category} {...register('category', { required: 'Select a category' })} />
          </Field>
          <Field label="Amount (PKR)" required error={errors.amount?.message}>
            <Input type="number" min="0" prefix="Rs" error={errors.amount} {...register('amount', { valueAsNumber: true, validate: (v) => v > 0 || 'Enter an amount greater than 0' })} />
          </Field>
          {isSalary && (
            <>
              <Field label="Instructor" hint="Links this payment to the instructor’s salary log">
                <Select placeholder="— Not linked —" options={instructors.map((i) => ({ value: i.id, label: i.name }))} {...register('instructorId')} />
              </Field>
              <Field label="Salary month">
                <Input type="month" {...register('salaryMonth')} />
              </Field>
            </>
          )}
          <Field label="Description" required error={errors.description?.message} className="sm:col-span-2">
            <Textarea rows={2} placeholder="e.g. K-Electric bill for November" error={errors.description} {...register('description', { required: 'Description is required' })} />
          </Field>
          <Field label="Date" required error={errors.date?.message}>
            <Input type="date" error={errors.date} {...register('date', { required: 'Date is required', validate: (v) => v <= todayISO() || 'Date cannot be in the future' })} />
          </Field>
          <Field label="Payment mode">
            <Select options={EXPENSE_MODES} {...register('mode')} />
          </Field>
          <Field label="Added by" hint="Filled from the logged-in user">
            <Input {...register('addedBy')} readOnly className="bg-slate-50" />
          </Field>
        </div>
        <Field label="Attachment (receipt / invoice)">
          <Controller name="attachment" control={control} render={({ field }) => <FileUpload value={field.value} onChange={field.onChange} onError={(m) => toast.error('Upload failed', m)} />} />
        </Field>
      </form>
    </Modal>
  );
}
