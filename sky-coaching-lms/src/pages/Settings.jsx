import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { Bell, Building2, Database, Download, History, KeyRound, Layers, Plus, RotateCcw, Save, Trash2, Upload, UserCircle2, Wallet, Receipt, X } from 'lucide-react';
import { useData, STORAGE_KEY } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import FileUpload from '../components/ui/FileUpload';
import { Field, Input, Select } from '../components/ui/FormField';
import { Badge } from '../components/ui/Badge';
import { PageHeader } from '../components/ui/misc';
import { formatDateTime } from '../utils/date';
import { cn, EMAIL_REGEX, formatPKR, isValidPhone } from '../utils/format';

const TABS = [
  { value: 'center', label: 'Center information', icon: Building2 },
  { value: 'academics', label: 'Classes & subjects', icon: Layers },
  { value: 'fees', label: 'Fee settings', icon: Wallet },
  { value: 'expenses', label: 'Expense categories', icon: Receipt },
  { value: 'profile', label: 'Admin profile', icon: UserCircle2 },
  { value: 'notifications', label: 'Notifications', icon: Bell },
  { value: 'data', label: 'Data & activity log', icon: Database },
];

/** Add / remove items of a configurable list (classes, subjects, categories, rooms). */
function ListManager({ title, description, items, onChange, usage = () => 0, placeholder }) {
  const toast = useToast();
  const [value, setValue] = useState('');
  const add = (e) => {
    e.preventDefault();
    const v = value.trim();
    if (!v) return;
    if (items.some((i) => i.toLowerCase() === v.toLowerCase())) {
      toast.error('Already exists', `"${v}" is already in the list.`);
      return;
    }
    onChange([...items, v], `Added "${v}" to ${title.toLowerCase()}`);
    toast.success('Added', `"${v}" is now available in all forms.`);
    setValue('');
  };
  const remove = (item) => {
    const n = usage(item);
    if (n > 0) {
      toast.error('Cannot remove', `"${item}" is used by ${n} record(s). Update those records first.`);
      return;
    }
    onChange(items.filter((i) => i !== item), `Removed "${item}" from ${title.toLowerCase()}`);
    toast.success('Removed', `"${item}" was removed.`);
  };
  return (
    <Card>
      <CardHeader title={title} subtitle={description} />
      <div className="p-5">
        <form onSubmit={add} className="flex gap-2">
          <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} />
          <Button type="submit" icon={Plus} disabled={!value.trim()}>
            Add
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {items.map((item) => {
            const n = usage(item);
            return (
              <span key={item} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-3 pr-1 text-[13px] font-medium text-slate-700">
                {item}
                {n > 0 && <span className="rounded bg-surface px-1.5 text-[11px] text-slate-400">{n}</span>}
                <button type="button" onClick={() => remove(item)} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove ${item}`}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            );
          })}
          {items.length === 0 && <p className="text-[13px] text-slate-400">No items yet.</p>}
        </div>
      </div>
    </Card>
  );
}

function CenterForm() {
  const { settings, updateSettings } = useData();
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm({ defaultValues: settings.center });
  useEffect(() => reset(settings.center), [settings.center, reset]);
  const onSubmit = (v) => {
    updateSettings({ center: v }, 'Updated coaching center information');
    toast.success('Center information saved', 'Receipts and reports now use the new details.');
  };
  return (
    <Card>
      <CardHeader title="Coaching center information" subtitle="Shown on receipts, reports and the login screen" icon={Building2} />
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 p-5 sm:grid-cols-2" noValidate>
        <Field label="Center name" required error={errors.name?.message}>
          <Input error={errors.name} {...register('name', { required: 'Center name is required' })} />
        </Field>
        <Field label="Tagline">
          <Input {...register('tagline')} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <Input {...register('address')} />
        </Field>
        <Field label="Landline">
          <Input {...register('phone')} />
        </Field>
        <Field label="Mobile / WhatsApp" error={errors.mobile?.message}>
          <Input error={errors.mobile} {...register('mobile', { validate: (v) => isValidPhone(v) || 'Use format 03XX-XXXXXXX' })} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" error={errors.email} {...register('email', { validate: (v) => !v || EMAIL_REGEX.test(v) || 'Enter a valid email' })} />
        </Field>
        <Field label="Website">
          <Input {...register('website')} />
        </Field>
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" icon={Save} disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

function FeeSettingsForm() {
  const { settings, updateSettings } = useData();
  const toast = useToast();
  const defaults = { feeStructure: settings.feeStructure, defaultSubjectFee: settings.defaultSubjectFee, defaultAdmissionFee: settings.defaultAdmissionFee, dueMode: settings.dueMode, dueDay: settings.dueDay, graceDays: settings.graceDays, reminderDays: settings.reminderDays, receiptPrefix: settings.receiptPrefix };
  const { register, handleSubmit, watch, reset, formState: { errors, isDirty } } = useForm({ defaultValues: defaults });
  useEffect(() => reset(defaults), [settings, reset]); // eslint-disable-line react-hooks/exhaustive-deps
  const dueMode = watch('dueMode');

  const onSubmit = (v) => {
    const feeStructure = Object.fromEntries(settings.classes.map((c) => [c, Number(v.feeStructure?.[c]) || 0]));
    updateSettings(
      { feeStructure, defaultSubjectFee: Number(v.defaultSubjectFee), defaultAdmissionFee: Number(v.defaultAdmissionFee), dueMode: v.dueMode, dueDay: Number(v.dueDay), graceDays: Number(v.graceDays), reminderDays: Number(v.reminderDays), receiptPrefix: v.receiptPrefix.trim().toUpperCase() || 'RCP' },
      'Updated fee settings',
    );
    toast.success('Fee settings saved', 'Due dates, dues lists and dashboard have been recalculated.');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader title="Monthly fee per subject" subtitle="Used to auto-calculate a student’s monthly fee on admission (rate × subjects)" icon={Wallet} />
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {settings.classes.map((c) => (
            <Field key={c} label={c}>
              <Input type="number" min="0" prefix="Rs" {...register(`feeStructure.${c}`)} />
            </Field>
          ))}
          <Field label="Default (for new classes)">
            <Input type="number" min="0" prefix="Rs" {...register('defaultSubjectFee')} />
          </Field>
          <Field label="Default admission fee">
            <Input type="number" min="0" prefix="Rs" {...register('defaultAdmissionFee')} />
          </Field>
        </div>
      </Card>
      <Card>
        <CardHeader title="Monthly fee due date" subtitle="How the next due date is calculated" icon={Wallet} />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Due date rule" className="sm:col-span-2">
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ['anniversary', 'Admission date + 1 month', 'Each student pays on the same date they joined (e.g. joined 14th → due every 14th).'],
                ['fixed', 'Fixed day every month', 'Everyone pays on the same day of the month (e.g. the 5th).'],
              ].map(([v, title, text]) => (
                <label key={v} className={cn('cursor-pointer rounded-xl border p-3.5 transition', dueMode === v ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-600/15' : 'border-slate-200 hover:border-brand-300')}>
                  <input type="radio" value={v} className="sr-only" {...register('dueMode')} />
                  <p className="text-[13px] font-semibold text-slate-800">{title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{text}</p>
                </label>
              ))}
            </div>
          </Field>
          {dueMode === 'fixed' && (
            <Field label="Due day of month" error={errors.dueDay?.message}>
              <Input type="number" min="1" max="28" error={errors.dueDay} {...register('dueDay', { validate: (v) => (v >= 1 && v <= 28) || 'Choose 1 – 28' })} />
            </Field>
          )}
          <Field label="Grace days" hint="Days added after the due date before it counts as overdue">
            <Input type="number" min="0" max="15" {...register('graceDays')} />
          </Field>
          <Field label="Upcoming-due reminder window (days)" hint="Students due within this many days appear in Upcoming Dues">
            <Input type="number" min="1" max="15" {...register('reminderDays')} />
          </Field>
          <Field label="Receipt number prefix" hint="e.g. RCP → RCP-2026-00045">
            <Input maxLength={6} {...register('receiptPrefix')} />
          </Field>
        </div>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" icon={Save} disabled={!isDirty}>
          Save fee settings
        </Button>
      </div>
    </form>
  );
}

function ProfileForm() {
  const { settings, updateSettings } = useData();
  const toast = useToast();
  const admin = settings.admin;
  const [avatar, setAvatar] = useState(admin.avatar ? { dataUrl: admin.avatar } : null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { name: admin.name, email: admin.email, phone: admin.phone, role: admin.role } });
  const pw = useForm({ defaultValues: { current: '', next: '', confirm: '' } });

  const onProfile = (v) => {
    updateSettings({ admin: { ...admin, ...v, avatar: avatar?.dataUrl || null } }, 'Updated admin profile');
    toast.success('Profile saved');
    reset(v);
  };
  const onPassword = (v) => {
    if (v.current !== admin.password) {
      pw.setError('current', { message: 'Current password is incorrect' });
      return;
    }
    updateSettings({ admin: { ...admin, password: v.next } }, 'Changed admin password');
    toast.success('Password changed', 'Use the new password next time you sign in.');
    pw.reset();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader title="Admin profile" subtitle="Name appears as “Added by” and “Received by” on records" icon={UserCircle2} />
        <form onSubmit={handleSubmit(onProfile)} className="space-y-4 p-5" noValidate>
          <FileUpload mode="photo" value={avatar} onChange={setAvatar} onError={(m) => toast.error('Upload failed', m)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required error={errors.name?.message}>
              <Input error={errors.name} {...register('name', { required: 'Name is required' })} />
            </Field>
            <Field label="Role">
              <Input {...register('role')} />
            </Field>
            <Field label="Login email" required error={errors.email?.message}>
              <Input type="email" error={errors.email} {...register('email', { required: 'Email is required', validate: (v) => EMAIL_REGEX.test(v) || 'Enter a valid email' })} />
            </Field>
            <Field label="Phone" error={errors.phone?.message}>
              <Input error={errors.phone} {...register('phone', { validate: (v) => isValidPhone(v) || 'Use format 03XX-XXXXXXX' })} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" icon={Save}>
              Save profile
            </Button>
          </div>
        </form>
      </Card>
      <Card>
        <CardHeader title="Change password" subtitle="Demo only — stored in this browser, not secure" icon={KeyRound} />
        <form onSubmit={pw.handleSubmit(onPassword)} className="space-y-4 p-5" noValidate>
          <Field label="Current password" error={pw.formState.errors.current?.message}>
            <Input type="password" error={pw.formState.errors.current} {...pw.register('current', { required: 'Required' })} />
          </Field>
          <Field label="New password" error={pw.formState.errors.next?.message}>
            <Input type="password" error={pw.formState.errors.next} {...pw.register('next', { required: 'Required', minLength: { value: 6, message: 'At least 6 characters' } })} />
          </Field>
          <Field label="Confirm new password" error={pw.formState.errors.confirm?.message}>
            <Input type="password" error={pw.formState.errors.confirm} {...pw.register('confirm', { validate: (v) => v === pw.getValues('next') || 'Passwords do not match' })} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" icon={KeyRound}>
              Update password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6 py-4">
      <span>
        <span className="block text-[13px] font-semibold text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{description}</span>
      </span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand-600' : 'bg-slate-300')}>
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-[#fff] shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  );
}

function NotificationsPanel() {
  const { settings, updateSettings } = useData();
  const toast = useToast();
  const prefs = settings.notifications;
  const set = (k) => (v) => {
    updateSettings({ notifications: { ...prefs, [k]: v } }, `Notification "${k}" ${v ? 'enabled' : 'disabled'}`);
    toast.success('Preference saved');
  };
  return (
    <Card>
      <CardHeader title="Notification preferences" subtitle="Choose which alerts appear in the bell menu" icon={Bell} />
      <div className="divide-y divide-slate-100 px-5">
        <Toggle checked={prefs.overdue} onChange={set('overdue')} label="Overdue fee alerts" description="Students who missed their due date" />
        <Toggle checked={prefs.upcoming} onChange={set('upcoming')} label="Upcoming fee dues" description={`Fees due within ${settings.reminderDays} days`} />
        <Toggle checked={prefs.contracts} onChange={set('contracts')} label="Instructor contract expiry" description="Contracts ending within 15 days" />
        <Toggle checked={prefs.batches} onChange={set('batches')} label="Full batch alerts" description="When a batch reaches its seat capacity" />
      </div>
    </Card>
  );
}

function DataPanel() {
  const { activity, students, batches, payments, expenses, instructors, resetDemoData, clearAllData, importData } = useData();
  const toast = useToast();
  const [confirm, setConfirm] = useState(null);
  const fileRef = useRef(null);
  const size = (() => {
    try {
      return Math.round((localStorage.getItem(STORAGE_KEY) || '').length / 1024);
    } catch {
      return 0;
    }
  })();

  const backup = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    const blob = new Blob([raw], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sky-lms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('Backup downloaded', 'Keep this file safe to restore your data later.');
  };

  const restore = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (importData(JSON.parse(reader.result))) toast.success('Backup restored', 'All screens now show the restored data.');
        else toast.error('Invalid backup file', 'This file was not created by Sky Coaching LMS.');
      } catch {
        toast.error('Invalid backup file', 'Could not read this file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Data storage" subtitle="Frontend demo — all data lives in this browser’s LocalStorage" icon={Database} />
        <div className="p-5">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Students', students.length],
              ['Batches', batches.length],
              ['Instructors', instructors.length],
              ['Payments', payments.length],
              ['Expenses', expenses.length],
              ['Storage used', `${size} KB`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-xs text-slate-500">{k}</p>
                <p className="text-base font-semibold text-slate-900">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="outline" icon={Download} onClick={backup}>
              Download backup (JSON)
            </Button>
            <Button variant="outline" icon={Upload} onClick={() => fileRef.current?.click()}>
              Restore backup
            </Button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ''; }} />
            <Button variant="outline" icon={RotateCcw} onClick={() => setConfirm('reset')}>
              Reset demo data
            </Button>
            <Button variant="danger-soft" icon={Trash2} onClick={() => setConfirm('clear')}>
              Clear all records
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Activity log" subtitle="Who added, edited or deleted records (latest first)" icon={History} actions={<Badge tone="gray">{activity.length} entries</Badge>} />
        <div className="max-h-[480px] divide-y divide-slate-100 overflow-y-auto">
          {activity.slice(0, 150).map((a) => (
            <div key={a.id} className="flex items-start gap-3 px-5 py-3">
              <Badge tone={a.action === 'Deleted' ? 'red' : a.action === 'Created' ? 'green' : a.action === 'Updated' ? 'blue' : 'gray'}>{a.action}</Badge>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-slate-800">{a.message}</p>
                <p className="text-xs text-slate-400">
                  {a.by} · {formatDateTime(a.at)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <ConfirmDialog
        open={confirm === 'reset'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          resetDemoData();
          toast.success('Demo data restored', 'Sample students, batches, fees and expenses have been reloaded.');
        }}
        title="Reset to demo data?"
        message="All current records will be replaced by the original sample data (20 students, 5 instructors, 8 batches). Download a backup first if you want to keep your changes."
        confirmLabel="Reset data"
        tone="warning"
      />
      <ConfirmDialog
        open={confirm === 'clear'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          clearAllData();
          toast.success('All records cleared', 'Settings were kept. You can start entering real data.');
        }}
        title="Clear all records?"
        message="This permanently deletes every student, batch, instructor, payment and expense in this browser. Settings and your login are kept. This cannot be undone."
        confirmLabel="Clear everything"
      />
    </div>
  );
}

export default function Settings() {
  const { settings, students, batches, instructors, expenses, updateSettings } = useData();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'center';

  return (
    <div>
      <PageHeader title="Settings" subtitle="Configure the center, master lists, fees and your profile" />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <Card className="h-fit p-2 lg:sticky lg:top-24">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setParams({ tab: t.value })}
                className={cn('flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition', t.value === tab ? 'bg-brand-50 text-brand-900' : 'text-slate-600 hover:bg-slate-50')}
              >
                <t.icon className={cn('h-4 w-4', t.value === tab ? 'text-brand-700' : 'text-slate-400')} />
                {t.label}
              </button>
            ))}
          </nav>
        </Card>

        <div className="min-w-0 space-y-6">
          {tab === 'center' && <CenterForm />}
          {tab === 'academics' && (
            <>
              <ListManager
                title="Classes"
                description="Appear in admission, batch and report filters"
                placeholder="e.g. 11th, MDCAT Prep"
                items={settings.classes}
                usage={(c) => students.filter((s) => s.className === c).length + batches.filter((b) => b.className === c).length}
                onChange={(classes, msg) => updateSettings({ classes, feeStructure: { ...Object.fromEntries(classes.map((c) => [c, settings.feeStructure[c] ?? settings.defaultSubjectFee])) } }, msg)}
              />
              <ListManager
                title="Subjects"
                description="Appear in admission, batch and instructor forms"
                placeholder="e.g. Statistics"
                items={settings.subjects}
                usage={(s) => students.filter((x) => x.subjects.includes(s)).length + batches.filter((b) => b.subject === s).length + instructors.filter((i) => i.subjects.includes(s)).length}
                onChange={(subjects, msg) => updateSettings({ subjects }, msg)}
              />
              <ListManager title="Rooms / locations" description="Suggested when creating a batch" placeholder="e.g. Room 4" items={settings.rooms || []} usage={(r) => batches.filter((b) => b.room === r).length} onChange={(rooms, msg) => updateSettings({ rooms }, msg)} />
            </>
          )}
          {tab === 'fees' && <FeeSettingsForm />}
          {tab === 'expenses' && (
            <ListManager
              title="Expense categories"
              description="Used in the expense form, filters and reports"
              placeholder="e.g. Water bill"
              items={settings.expenseCategories}
              usage={(c) => expenses.filter((e) => e.category === c).length}
              onChange={(expenseCategories, msg) => updateSettings({ expenseCategories }, msg)}
            />
          )}
          {tab === 'profile' && <ProfileForm />}
          {tab === 'notifications' && <NotificationsPanel />}
          {tab === 'data' && <DataPanel />}
          {tab === 'fees' && <p className="text-xs text-slate-400">Current default admission fee: {formatPKR(settings.defaultAdmissionFee)}</p>}
        </div>
      </div>
    </div>
  );
}
