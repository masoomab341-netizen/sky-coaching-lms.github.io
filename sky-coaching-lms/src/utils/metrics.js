// Aggregations shared by Dashboard, Expenses and Reports.
import { endOfMonth, isBetween, lastMonths, monthKey, monthLabel } from './date';

export function sumBy(rows, fn) {
  return rows.reduce((s, r) => s + (Number(fn(r)) || 0), 0);
}

/** Fee income and expenses per month for the last `count` months. */
export function incomeExpenseSeries(payments, expenses, count = 6, endISO) {
  return lastMonths(count, endISO).map((key) => {
    const income = sumBy(payments.filter((p) => monthKey(p.date) === key), (p) => p.amountPaid);
    const expense = sumBy(expenses.filter((e) => monthKey(e.date) === key), (e) => e.amount);
    return { key, label: monthLabel(key).split(' ')[0], fullLabel: monthLabel(key), income, expense, net: income - expense };
  });
}

/** Admissions + active students at the end of each month. */
export function enrollmentSeries(students, count = 6, endISO) {
  return lastMonths(count, endISO).map((key) => {
    const end = endOfMonth(`${key}-01`);
    const admissions = students.filter((s) => monthKey(s.admissionDate) === key).length;
    const active = students.filter((s) => s.admissionDate <= end && (s.status === 'Active' || (s.statusChangedAt && s.statusChangedAt > end))).length;
    return { key, label: monthLabel(key).split(' ')[0], admissions, active };
  });
}

export function inRange(rows, field, { from, to }) {
  return rows.filter((r) => isBetween(r[field], from, to));
}

export function groupSum(rows, keyFn, valueFn) {
  const map = new Map();
  rows.forEach((r) => {
    const k = keyFn(r);
    map.set(k, (map.get(k) || 0) + (Number(valueFn(r)) || 0));
  });
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}
