import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { CheckCircle2, UserSquare2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import MultiSelect from '../ui/MultiSelect';
import { Field, Input, Select } from '../ui/FormField';
import { SectionTitle } from '../ui/misc';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { addDays, addMonths, todayISO } from '../../utils/date';
import { EMAIL_REGEX, isValidPhone, normalisePhone } from '../../utils/format';

export const SALARY_TYPES = ['Fixed Monthly', 'Per Class', 'Percentage'];
export const INSTRUCTOR_STATUSES = ['Active', 'On Leave', 'Contract Ended'];

const empty = () => {
  const start = todayISO();
  const end = addMonths(start, 12);
  return {
    name: '', subjects: [], phone: '', email: '', experience: '', qualification: '', salary: '', salaryType: 'Fixed Monthly',
    contractStart: start, contractEnd: end, contractSignDate: start, contractRenewalDate: addDays(end, -30), status: 'Active',
  };
};

export default function InstructorForm({ open, onClose, instructor, onSaved }) {
  const { settings, instructors, addInstructor, updateInstructor } = useData();
  const toast = useToast();
  const isEdit = Boolean(instructor);
  const { register, handleSubmit, control, watch, reset, formState: { errors } } = useForm({ defaultValues: empty() });

  useEffect(() => {
    if (open) reset(instructor ? { ...empty(), ...instructor } : empty());
  }, [open, instructor, reset]);

  const salaryType = watch('salaryType');
  const contractStart = watch('contractStart');

  const onSubmit = (v) => {
    const record = { ...v, name: v.name.trim(), phone: normalisePhone(v.phone), salary: Number(v.salary) };
    if (isEdit) {
      updateInstructor(instructor.id, record);
      toast.success('Instructor updated', `${record.name}'s record has been saved.`);
    } else {
      addInstructor(record);
      toast.success('Instructor added', `${record.name} is now available for batch assignment.`);
    }
    onSaved?.();
    onClose();
  };

  const salaryLabel = salaryType === 'Percentage' ? 'Share of student fee (%)' : salaryType === 'Per Class' ? 'Rate per class (PKR)' : 'Monthly salary (PKR)';

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={UserSquare2}
      title={isEdit ? `Edit Instructor — ${instructor.name}` : 'Add Instructor'}
      subtitle="Assigned batches are linked automatically from the timetable"
      closeOnBackdrop={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="instructor-form" icon={CheckCircle2}>
            {isEdit ? 'Save changes' : 'Add instructor'}
          </Button>
        </>
      }
    >
      <form id="instructor-form" onSubmit={handleSubmit(onSubmit, () => toast.error('Please fix the highlighted fields'))} className="space-y-6" noValidate>
        <section>
          <SectionTitle>Profile</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Instructor name" required error={errors.name?.message}>
              <Input placeholder="e.g. Ayesha Siddiqui" error={errors.name} {...register('name', { required: 'Name is required' })} />
            </Field>
            <Field label="Subject(s) taught" required error={errors.subjects?.message}>
              <Controller name="subjects" control={control} rules={{ validate: (v) => v.length > 0 || 'Select at least one subject' }} render={({ field }) => <MultiSelect value={field.value} onChange={field.onChange} options={settings.subjects} placeholder="Select subjects" error={errors.subjects} />} />
            </Field>
            <Field label="Contact number" required error={errors.phone?.message}>
              <Input placeholder="03XX-XXXXXXX" inputMode="tel" error={errors.phone} {...register('phone', { required: 'Contact number is required', validate: (v) => isValidPhone(v) || 'Use format 03XX-XXXXXXX' })} />
            </Field>
            <Field label="Email" error={errors.email?.message}>
              <Input
                type="email"
                placeholder="name@skycoaching.pk"
                error={errors.email}
                {...register('email', {
                  validate: (v) => {
                    if (v && !EMAIL_REGEX.test(v)) return 'Enter a valid email';
                    if (v && instructors.some((i) => i.email?.toLowerCase() === v.toLowerCase() && i.id !== instructor?.id)) return 'Email already used by another instructor';
                    return true;
                  },
                })}
              />
            </Field>
            <Field label="Experience">
              <Input placeholder="e.g. 8 years" {...register('experience')} />
            </Field>
            <Field label="Qualification">
              <Input placeholder="e.g. M.Sc. Physics" {...register('qualification')} />
            </Field>
          </div>
        </section>

        <section>
          <SectionTitle>Salary</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Salary type">
              <Select options={SALARY_TYPES} {...register('salaryType')} />
            </Field>
            <Field label={salaryLabel} required error={errors.salary?.message}>
              <Input
                type="number"
                min="0"
                prefix={salaryType === 'Percentage' ? '%' : 'Rs'}
                error={errors.salary}
                {...register('salary', {
                  valueAsNumber: true,
                  validate: (v) => {
                    if (!(v > 0)) return 'Enter a salary amount';
                    if (salaryType === 'Percentage' && v > 100) return 'Percentage must be 100 or less';
                    return true;
                  },
                })}
              />
            </Field>
          </div>
        </section>

        <section>
          <SectionTitle>Contract</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contract start date" required error={errors.contractStart?.message}>
              <Input type="date" error={errors.contractStart} {...register('contractStart', { required: 'Required' })} />
            </Field>
            <Field label="Contract end date" required error={errors.contractEnd?.message}>
              <Input type="date" min={contractStart} error={errors.contractEnd} {...register('contractEnd', { required: 'Required', validate: (v) => v > contractStart || 'End date must be after start date' })} />
            </Field>
            <Field label="Contract sign date">
              <Input type="date" {...register('contractSignDate')} />
            </Field>
            <Field label="Contract renewal date" hint="An alert appears 15 days before the contract ends">
              <Input type="date" {...register('contractRenewalDate')} />
            </Field>
            <Field label="Status">
              <Select options={INSTRUCTOR_STATUSES} {...register('status')} />
            </Field>
          </div>
        </section>
      </form>
    </Modal>
  );
}
