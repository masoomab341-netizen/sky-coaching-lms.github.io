// Central data store. Every module reads and writes through here, so a change
// in one place (e.g. a new fee payment) instantly updates every other screen.
// Data is persisted to LocalStorage — this is a frontend-only demo database.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createSeedData } from '../data/seed';
import { uid } from '../utils/ids';
import { todayISO } from '../utils/date';
import { studentFeeSummary } from '../utils/fees';
import { batchStats } from '../utils/schedule';
import { useToast } from './ToastContext';

export const STORAGE_KEY = 'sky-lms-data-v1';
const DataContext = createContext(null);

// The demo admin was renamed ("Ahmed Raza", then "Masooma Batool", now just "Admin").
// Data saved by an older build still carries an old default name, so swap it wherever it was stored.
const OLD_ADMINS = ['Ahmed Raza', 'Masooma Batool'];
const NEW_ADMIN = 'Admin';
function migrateAdminName(data) {
  if (!OLD_ADMINS.includes(data.settings?.admin?.name)) return data;
  const swap = (v) => (OLD_ADMINS.includes(v) ? NEW_ADMIN : v);
  return {
    ...data,
    settings: { ...data.settings, admin: { ...data.settings.admin, name: NEW_ADMIN } },
    payments: (data.payments || []).map((p) => ({ ...p, receivedBy: swap(p.receivedBy) })),
    expenses: (data.expenses || []).map((e) => ({ ...e, addedBy: swap(e.addedBy) })),
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1) return migrateAdminName(parsed);
    }
  } catch {
    /* corrupted storage — fall back to demo data */
  }
  return createSeedData();
}

const STUDENT_FIELD_LABELS = {
  name: 'Name', fatherName: 'Father name', className: 'Class', subjects: 'Subjects', school: 'School', mobile: 'Mobile',
  whatsapp: 'WhatsApp', parentMobile: 'Parent mobile', address: 'Address', gender: 'Gender', dob: 'Date of birth',
  batchIds: 'Batches', admissionDate: 'Admission date', monthlyFee: 'Monthly fee', admissionFee: 'Admission fee',
  discountType: 'Discount type', discountValue: 'Discount', discountReason: 'Discount reason', status: 'Status', photo: 'Photo',
};

function diffFields(before, after, labels) {
  return Object.keys(labels)
    .filter((k) => JSON.stringify(before[k] ?? '') !== JSON.stringify(after[k] ?? ''))
    .map((k) => labels[k]);
}

export function DataProvider({ children }) {
  const [data, setData] = useState(loadData);
  const toast = useToast();
  const warnedQuota = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;

  // Persist on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      warnedQuota.current = false;
    } catch {
      if (!warnedQuota.current) {
        warnedQuota.current = true;
        toast.error('Storage is full', 'Browser storage limit reached. Remove large attachments or photos and try again.');
      }
    }
  }, [data, toast]);

  const adminName = data.settings.admin.name;

  /** Helper that applies a change and appends an audit-log entry. */
  const commit = useCallback(
    (updater, log) => {
      setData((prev) => {
        const next = updater(prev);
        if (!log) return next;
        const entry = { id: uid('act'), by: prev.settings.admin.name, at: new Date().toISOString(), ...(typeof log === 'function' ? log(prev, next) : log) };
        return { ...next, activity: [entry, ...(next.activity || [])].slice(0, 400) };
      });
    },
    [],
  );

  // ---------- Students ----------
  const addStudent = useCallback(
    (values) => {
      const current = dataRef.current;
      const seq = (current.counters.student || 0) + 1;
      const year = (values.admissionDate || todayISO()).slice(0, 4);
      const created = {
        ...values,
        id: uid('stu'),
        regNo: `${current.settings.studentPrefix || 'SCC'}-${year}-${String(seq).padStart(4, '0')}`,
        statusChangedAt: values.status === 'Active' ? null : todayISO(),
        createdAt: new Date().toISOString(),
      };
      // keep the ref ahead of React state so a payment recorded right after admission finds the student
      dataRef.current = { ...current, students: [...current.students, created], counters: { ...current.counters, student: seq } };
      commit(
        (prev) => ({ ...prev, students: [...prev.students, created], counters: { ...prev.counters, student: Math.max(prev.counters.student || 0, seq) } }),
        { action: 'Created', entity: 'student', entityId: created.id, message: `New admission: ${created.name} (${created.regNo})` },
      );
      return created;
    },
    [commit],
  );

  const updateStudent = useCallback(
    (id, values) => {
      commit(
        (prev) => ({
          ...prev,
          students: prev.students.map((s) => {
            if (s.id !== id) return s;
            const statusChanged = values.status && values.status !== s.status;
            return { ...s, ...values, statusChangedAt: statusChanged ? (values.status === 'Active' ? null : todayISO()) : s.statusChangedAt, updatedAt: new Date().toISOString() };
          }),
        }),
        (prev) => {
          const before = prev.students.find((s) => s.id === id);
          const changed = diffFields(before, { ...before, ...values }, STUDENT_FIELD_LABELS);
          return { action: 'Updated', entity: 'student', entityId: id, message: `Updated ${before.name}${changed.length ? ` — ${changed.join(', ')}` : ''}`, changes: changed };
        },
      );
    },
    [commit],
  );

  const deleteStudent = useCallback(
    (id) => {
      commit(
        (prev) => ({ ...prev, students: prev.students.filter((s) => s.id !== id), payments: prev.payments.filter((p) => p.studentId !== id) }),
        (prev) => {
          const s = prev.students.find((x) => x.id === id);
          return { action: 'Deleted', entity: 'student', entityId: id, message: `Deleted student ${s?.name} (${s?.regNo}) and their payment records` };
        },
      );
    },
    [commit],
  );

  // ---------- Batches ----------
  const addBatch = useCallback(
    (values) => {
      const created = { ...values, id: uid('bat'), closed: false, createdAt: new Date().toISOString() };
      commit((prev) => ({ ...prev, batches: [...prev.batches, created] }), { action: 'Created', entity: 'batch', entityId: created.id, message: `Created batch ${created.code} (${created.className} · ${created.subject})` });
      return created;
    },
    [commit],
  );

  const updateBatch = useCallback(
    (id, values) => {
      commit(
        (prev) => ({ ...prev, batches: prev.batches.map((b) => (b.id === id ? { ...b, ...values } : b)) }),
        (prev) => {
          const b = prev.batches.find((x) => x.id === id);
          let message = `Updated batch ${values.code || b.code}`;
          if (Object.keys(values).length === 1 && 'closed' in values) message = `${values.closed ? 'Closed' : 'Reopened'} batch ${b.code} for admissions`;
          return { action: 'Updated', entity: 'batch', entityId: id, message };
        },
      );
    },
    [commit],
  );

  const deleteBatch = useCallback(
    (id) => {
      commit(
        (prev) => ({
          ...prev,
          batches: prev.batches.filter((b) => b.id !== id),
          students: prev.students.map((s) => ((s.batchIds || []).includes(id) ? { ...s, batchIds: s.batchIds.filter((x) => x !== id) } : s)),
        }),
        (prev) => ({ action: 'Deleted', entity: 'batch', entityId: id, message: `Deleted batch ${prev.batches.find((b) => b.id === id)?.code}` }),
      );
    },
    [commit],
  );

  // ---------- Instructors ----------
  const addInstructor = useCallback(
    (values) => {
      const created = { ...values, id: uid('ins'), joinedOn: values.contractStart || todayISO(), createdAt: new Date().toISOString() };
      commit((prev) => ({ ...prev, instructors: [...prev.instructors, created] }), { action: 'Created', entity: 'instructor', entityId: created.id, message: `Added instructor ${created.name}` });
      return created;
    },
    [commit],
  );

  const updateInstructor = useCallback(
    (id, values) => {
      commit((prev) => ({ ...prev, instructors: prev.instructors.map((i) => (i.id === id ? { ...i, ...values } : i)) }), { action: 'Updated', entity: 'instructor', entityId: id, message: `Updated instructor ${values.name || ''}`.trim() });
    },
    [commit],
  );

  const deleteInstructor = useCallback(
    (id) => {
      commit(
        (prev) => ({
          ...prev,
          instructors: prev.instructors.filter((i) => i.id !== id),
          batches: prev.batches.map((b) => (b.instructorId === id ? { ...b, instructorId: '' } : b)),
        }),
        (prev) => ({ action: 'Deleted', entity: 'instructor', entityId: id, message: `Deleted instructor ${prev.instructors.find((i) => i.id === id)?.name}` }),
      );
    },
    [commit],
  );

  // ---------- Fee payments ----------
  const addPayment = useCallback(
    (values) => {
      const current = dataRef.current;
      const seq = (current.counters.receipt || 0) + 1;
      const year = (values.date || todayISO()).slice(0, 4);
      const created = {
        ...values,
        id: uid('pay'),
        receiptNo: `${current.settings.receiptPrefix || 'RCP'}-${year}-${String(seq).padStart(5, '0')}`,
        receivedBy: current.settings.admin.name,
        createdAt: new Date().toISOString(),
      };
      dataRef.current = { ...current, counters: { ...current.counters, receipt: seq } };
      const student = current.students.find((x) => x.id === values.studentId);
      commit(
        (prev) => ({ ...prev, payments: [...prev.payments, created], counters: { ...prev.counters, receipt: Math.max(prev.counters.receipt || 0, seq) } }),
        { action: 'Created', entity: 'payment', entityId: created.id, message: `Fee received from ${student?.name}: Rs ${Number(values.amountPaid).toLocaleString('en-PK')} (${created.receiptNo})` },
      );
      return created;
    },
    [commit],
  );

  const deletePayment = useCallback(
    (id) => {
      commit(
        (prev) => ({ ...prev, payments: prev.payments.filter((p) => p.id !== id) }),
        (prev) => ({ action: 'Deleted', entity: 'payment', entityId: id, message: `Voided receipt ${prev.payments.find((p) => p.id === id)?.receiptNo}` }),
      );
    },
    [commit],
  );

  // ---------- Expenses (instructor salaries live here too) ----------
  const addExpense = useCallback(
    (values) => {
      const created = { addedBy: adminName, ...values, id: uid('exp'), createdAt: new Date().toISOString() };
      commit((prev) => ({ ...prev, expenses: [...prev.expenses, created] }), {
        action: 'Created',
        entity: values.instructorId ? 'salary' : 'expense',
        entityId: created.id,
        message: `${values.instructorId ? 'Salary recorded' : 'Expense added'}: ${values.description} — Rs ${Number(values.amount).toLocaleString('en-PK')}`,
      });
      return created;
    },
    [commit, adminName],
  );

  const updateExpense = useCallback(
    (id, values) => {
      commit((prev) => ({ ...prev, expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...values } : e)) }), { action: 'Updated', entity: 'expense', entityId: id, message: `Updated expense: ${values.description || ''}` });
    },
    [commit],
  );

  const deleteExpense = useCallback(
    (id) => {
      commit(
        (prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }),
        (prev) => ({ action: 'Deleted', entity: 'expense', entityId: id, message: `Deleted expense: ${prev.expenses.find((e) => e.id === id)?.description}` }),
      );
    },
    [commit],
  );

  // ---------- Settings ----------
  const updateSettings = useCallback(
    (patch, message = 'Settings updated') => {
      commit((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }), { action: 'Updated', entity: 'settings', entityId: null, message });
    },
    [commit],
  );

  const markNotificationsRead = useCallback((ids) => {
    setData((prev) => ({ ...prev, readNotifications: Array.from(new Set([...(prev.readNotifications || []), ...ids])).slice(-300) }));
  }, []);

  const resetDemoData = useCallback(() => setData(createSeedData()), []);

  /** Restore a JSON backup created from Settings → Data. Returns false if the file is not valid. */
  const importData = useCallback((obj) => {
    const ok = obj && obj.version === 1 && Array.isArray(obj.students) && Array.isArray(obj.batches) && obj.settings;
    if (ok) setData({ readNotifications: [], activity: [], counters: { student: obj.students.length, receipt: (obj.payments || []).length }, payments: [], expenses: [], instructors: [], ...obj });
    return Boolean(ok);
  }, []);

  const clearAllData = useCallback(() => {
    setData((prev) => ({
      ...createSeedData(),
      settings: prev.settings,
      students: [],
      batches: [],
      instructors: [],
      payments: [],
      expenses: [],
      activity: [{ id: uid('act'), action: 'System', entity: 'system', entityId: null, message: 'All records cleared', by: prev.settings.admin.name, at: new Date().toISOString() }],
      counters: { student: 0, receipt: 0 },
    }));
  }, []);

  // ---------- Derived data (recomputed whenever records change) ----------
  const today = todayISO();
  const feeSummaries = useMemo(() => {
    const map = {};
    data.students.forEach((s) => {
      map[s.id] = studentFeeSummary(s, data.payments, data.settings, today);
    });
    return map;
  }, [data.students, data.payments, data.settings, today]);

  const batchInfo = useMemo(() => {
    const map = {};
    data.batches.forEach((b) => {
      map[b.id] = batchStats(b, data.students);
    });
    return map;
  }, [data.batches, data.students]);

  const value = useMemo(
    () => ({
      ...data,
      today,
      feeSummaries,
      batchInfo,
      addStudent,
      updateStudent,
      deleteStudent,
      addBatch,
      updateBatch,
      deleteBatch,
      addInstructor,
      updateInstructor,
      deleteInstructor,
      addPayment,
      deletePayment,
      addExpense,
      updateExpense,
      deleteExpense,
      updateSettings,
      markNotificationsRead,
      resetDemoData,
      importData,
      clearAllData,
    }),
    [data, today, feeSummaries, batchInfo, addStudent, updateStudent, deleteStudent, addBatch, updateBatch, deleteBatch, addInstructor, updateInstructor, deleteInstructor, addPayment, deletePayment, addExpense, updateExpense, deleteExpense, updateSettings, markNotificationsRead, resetDemoData, importData, clearAllData],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
