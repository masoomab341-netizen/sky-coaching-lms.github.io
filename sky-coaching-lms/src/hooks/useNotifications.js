import { useMemo } from 'react';
import { useData } from '../context/DataContext';
import { diffDays, formatDate } from '../utils/date';
import { formatPKR } from '../utils/format';
import { BATCH_STATUS } from '../utils/schedule';

/** Builds live notifications from the shared data (overdue fees, dues, contracts, batches). */
export function useNotifications() {
  const { students, instructors, batches, feeSummaries, batchInfo, settings, today, readNotifications = [] } = useData();
  const prefs = settings.notifications || {};

  return useMemo(() => {
    const list = [];
    if (prefs.overdue) {
      students
        .filter((s) => s.status === 'Active' && feeSummaries[s.id]?.overdueAmount > 0)
        .forEach((s) => {
          const f = feeSummaries[s.id];
          list.push({ id: `overdue-${s.id}-${f.overdueAmount}`, type: 'overdue', title: `${s.name} — fee overdue`, message: `${formatPKR(f.overdueAmount)} overdue by ${f.maxDaysOverdue} day(s)`, link: `/students/${s.id}`, sort: 0 });
        });
    }
    if (prefs.upcoming) {
      students
        .filter((s) => s.status === 'Active')
        .forEach((s) => {
          const f = feeSummaries[s.id];
          const due = f?.ledger.find((r) => r.balance > 0 && r.dueDate >= today);
          if (due && f.overdueAmount === 0 && due.daysUntilDue <= (settings.reminderDays ?? 5)) {
            list.push({ id: `due-${s.id}-${due.key}`, type: 'upcoming', title: `${s.name} — fee due ${due.daysUntilDue === 0 ? 'today' : `in ${due.daysUntilDue} day(s)`}`, message: `${formatPKR(due.balance)} for ${due.label} · ${formatDate(due.dueDate)}`, link: '/fees?tab=upcoming', sort: 1 });
          }
        });
    }
    if (prefs.contracts) {
      instructors
        .filter((i) => i.status !== 'Contract Ended' && i.contractEnd)
        .forEach((i) => {
          const days = diffDays(today, i.contractEnd);
          if (days <= 15) {
            list.push({ id: `contract-${i.id}-${i.contractEnd}`, type: 'contract', title: `${i.name} — contract ${days < 0 ? 'expired' : 'expiring'}`, message: days < 0 ? `Ended ${formatDate(i.contractEnd)}` : `Ends ${formatDate(i.contractEnd)} (${days} day(s) left)`, link: `/instructors/${i.id}`, sort: 2 });
          }
        });
    }
    if (prefs.batches) {
      batches.forEach((b) => {
        const info = batchInfo[b.id];
        if (info?.status === BATCH_STATUS.FULL) list.push({ id: `full-${b.id}-${info.filled}`, type: 'batch', title: `${b.code} is full`, message: `${info.filled}/${info.capacity} seats filled — consider a new batch`, link: '/batches', sort: 3 });
      });
    }
    list.sort((a, b) => a.sort - b.sort);
    const unread = list.filter((n) => !readNotifications.includes(n.id));
    return { list, unreadCount: unread.length, isRead: (id) => readNotifications.includes(id) };
  }, [students, instructors, batches, feeSummaries, batchInfo, prefs, settings.reminderDays, today, readNotifications]);
}
