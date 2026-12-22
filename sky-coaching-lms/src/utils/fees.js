// Fee engine — turns a student + their payments into a monthly ledger.
// Everything (student list, fee page, dashboard, reports) reads fee status
// from here, so all screens always agree with each other.
import { addDays, addMonths, diffDays, monthKey, monthLabel, startOfMonth, todayISO, parseISO, toISO } from './date';

export const FEE_STATUS = {
  PAID: 'Paid',
  PARTIAL: 'Partially Paid',
  UNPAID: 'Unpaid',
  OVERDUE: 'Overdue',
};

export const MONTHLY_FEE = 'Monthly Fee';
export const ONE_TIME_TYPES = ['Admission Fee', 'Exam Fee', 'Material Fee', 'Other Charge'];
export const PAYMENT_TYPES = [MONTHLY_FEE, ...ONE_TIME_TYPES];
export const PAYMENT_MODES = ['Cash', 'Bank Transfer', 'JazzCash', 'Easypaisa', 'Card'];

/** Monthly fee after discount. */
export function netMonthlyFee(student) {
  const gross = Number(student?.monthlyFee) || 0;
  const value = Number(student?.discountValue) || 0;
  if (student?.discountType === 'percent') return Math.max(0, Math.round(gross - (gross * Math.min(value, 100)) / 100));
  if (student?.discountType === 'fixed') return Math.max(0, gross - value);
  return gross;
}

export function discountAmount(student) {
  return (Number(student?.monthlyFee) || 0) - netMonthlyFee(student);
}

/** Suggested monthly fee from settings: per-subject rate for the class × number of subjects. */
export function suggestedMonthlyFee(settings, className, subjectCount) {
  const rate = Number(settings?.feeStructure?.[className]) || Number(settings?.defaultSubjectFee) || 0;
  return rate * Math.max(subjectCount, 0);
}

/** The k-th billing period of a student (k = 0 is the admission month). */
export function getPeriod(student, k, settings) {
  const admission = student.admissionDate || todayISO();
  const grace = Number(settings?.graceDays) || 0;

  if (settings?.dueMode === 'fixed') {
    const start = addMonths(startOfMonth(admission), k);
    const d = parseISO(start);
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(Number(settings.dueDay) || 5, lastDay));
    let dueDate = toISO(d);
    if (k === 0 && dueDate < admission) dueDate = addDays(admission, grace);
    return { k, key: monthKey(start), label: monthLabel(monthKey(start)), start, dueDate };
  }

  // Default: anniversary of the admission date (admission date + k months)
  const start = addMonths(admission, k);
  return { k, key: monthKey(start), label: monthLabel(monthKey(start)), start, dueDate: addDays(start, grace) };
}

/** First fee due date shown on the admission form before saving. */
export function firstDueDate(admissionDate, settings) {
  return getPeriod({ admissionDate }, 0, settings).dueDate;
}

function paidFor(payments, studentId, key) {
  return payments
    .filter((p) => p.studentId === studentId && p.type === MONTHLY_FEE && p.period === key)
    .reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
}

/** Amount due for a period: the amount recorded on its first payment (so later fee changes
 *  don't rewrite history), otherwise the student's current net monthly fee. */
function dueFor(payments, studentId, key, currentDue) {
  const first = payments.find((p) => p.studentId === studentId && p.type === MONTHLY_FEE && p.period === key);
  return first && Number(first.amountDue) > 0 ? Number(first.amountDue) : currentDue;
}

/**
 * Build the monthly ledger for one student.
 * Includes every period from admission up to "today + reminder window"
 * (so upcoming dues show), or up to the date the student left.
 */
export function buildLedger(student, payments, settings, today = todayISO()) {
  const due = netMonthlyFee(student);
  const window = Number(settings?.reminderDays ?? 5);
  const horizon = student.status === 'Active' ? addDays(today, window) : student.statusChangedAt || today;
  const paidKeys = payments.filter((p) => p.studentId === student.id && p.type === MONTHLY_FEE).map((p) => p.period);
  const maxPaidKey = paidKeys.sort().at(-1) || '';

  const rows = [];
  for (let k = 0; k < 240; k += 1) {
    const period = getPeriod(student, k, settings);
    const inWindow = student.status === 'Active' ? period.dueDate <= horizon : period.start <= horizon;
    if (!inWindow && period.key > maxPaidKey) break;
    const paid = paidFor(payments, student.id, period.key);
    const periodDue = dueFor(payments, student.id, period.key, due);
    const balance = Math.max(0, periodDue - paid);
    let status;
    if (balance === 0) status = FEE_STATUS.PAID;
    else if (period.dueDate < today) status = FEE_STATUS.OVERDUE;
    else if (paid > 0) status = FEE_STATUS.PARTIAL;
    else status = FEE_STATUS.UNPAID;
    rows.push({
      ...period,
      studentId: student.id,
      due: periodDue,
      paid,
      balance,
      status,
      isPartial: paid > 0 && balance > 0,
      daysOverdue: status === FEE_STATUS.OVERDUE ? diffDays(period.dueDate, today) : 0,
      daysUntilDue: diffDays(today, period.dueDate),
    });
  }
  return rows;
}

/** One summary object per student — used for badges, cards and reports. */
export function studentFeeSummary(student, payments, settings, today = todayISO()) {
  const ledger = buildLedger(student, payments, settings, today);
  const overdueRows = ledger.filter((r) => r.status === FEE_STATUS.OVERDUE);
  const openRows = ledger.filter((r) => r.balance > 0 && r.status !== FEE_STATUS.OVERDUE);
  const overdueAmount = overdueRows.reduce((s, r) => s + r.balance, 0);
  const pendingAmount = openRows.reduce((s, r) => s + r.balance, 0);
  const totalPaidMonthly = ledger.reduce((s, r) => s + r.paid, 0);

  const oneTimePaid = payments
    .filter((p) => p.studentId === student.id && p.type === 'Admission Fee')
    .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
  const admissionFeeBalance = Math.max(0, (Number(student.admissionFee) || 0) - oneTimePaid);

  let status = FEE_STATUS.PAID;
  if (overdueRows.length) status = FEE_STATUS.OVERDUE;
  else if (ledger.some((r) => r.isPartial)) status = FEE_STATUS.PARTIAL;
  else if (ledger.some((r) => r.status === FEE_STATUS.UNPAID && r.dueDate <= today)) status = FEE_STATUS.UNPAID;

  const firstOpen = ledger.find((r) => r.balance > 0);
  const nextDueDate = firstOpen ? firstOpen.dueDate : getPeriod(student, ledger.length, settings).dueDate;

  return {
    ledger,
    status,
    overdueAmount,
    pendingAmount,
    balance: overdueAmount + pendingAmount,
    admissionFeeBalance,
    totalPaidMonthly,
    nextDueDate,
    maxDaysOverdue: overdueRows.reduce((m, r) => Math.max(m, r.daysOverdue), 0),
    overdueMonths: overdueRows.length,
  };
}

/** Periods a payment can be recorded against: open balances + a few future months (advance). */
export function paymentPeriodOptions(student, payments, settings, today = todayISO()) {
  const ledger = buildLedger(student, payments, settings, today);
  const options = ledger.filter((r) => r.balance > 0);
  const due = netMonthlyFee(student);
  for (let k = ledger.length; k < ledger.length + 3; k += 1) {
    const p = getPeriod(student, k, settings);
    const paid = paidFor(payments, student.id, p.key);
    const pDue = dueFor(payments, student.id, p.key, due);
    if (pDue - paid > 0) options.push({ ...p, due: pDue, paid, balance: pDue - paid, status: paid > 0 ? FEE_STATUS.PARTIAL : FEE_STATUS.UNPAID });
  }
  return options;
}

/** Next due date after a payment for `periodKey` leaving `remaining` unpaid. */
export function nextDueAfterPayment(student, payments, settings, periodKey, remaining) {
  for (let k = 0; k < 260; k += 1) {
    const p = getPeriod(student, k, settings);
    if (p.key === periodKey) {
      if (remaining > 0) return p.dueDate;
      // find the next period that will still have a balance
      const due = netMonthlyFee(student);
      for (let j = k + 1; j < k + 30; j += 1) {
        const nxt = getPeriod(student, j, settings);
        if (due - paidFor(payments, student.id, nxt.key) > 0) return nxt.dueDate;
      }
      return getPeriod(student, k + 1, settings).dueDate;
    }
  }
  return '';
}

/** Ledger rows for every student — the fee page tabs filter this list. */
export function allLedgerRows(students, payments, settings, today = todayISO()) {
  return students.flatMap((s) => buildLedger(s, payments, settings, today).map((r) => ({ ...r, student: s })));
}

export function sumPaymentsBetween(payments, from, to) {
  return payments
    .filter((p) => (!from || p.date >= from) && (!to || p.date <= to))
    .reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
}
