import { forwardRef } from 'react';
import { LogoMark } from '../../layout/Logo';
import { formatDate, formatDateTime, monthLabel } from '../../utils/date';
import { formatPKR } from '../../utils/format';

/** Printable fee receipt. */
const FeeReceipt = forwardRef(function FeeReceipt({ payment, student, batches = [], center }, ref) {
  const remaining = Math.max(0, (Number(payment.balanceBefore ?? payment.amountDue) || 0) - (Number(payment.amountPaid) || 0));
  const rows = [
    ['Receipt No.', payment.receiptNo],
    ['Payment Date', formatDate(payment.date)],
    ['Student Name', student?.name || 'Deleted student'],
    ['Registration No.', student?.regNo || '—'],
    ["Father's Name", student?.fatherName || '—'],
    ['Class', student?.className || '—'],
    ['Subject(s)', student?.subjects?.join(', ') || '—'],
    ['Batch(es)', batches.map((b) => `${b.code}`).join(', ') || '—'],
  ];
  return (
    <div ref={ref} className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-surface p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4 border-b border-dashed border-slate-300 pb-5">
        <div className="flex items-center gap-3">
          <LogoMark className="h-12 w-12" />
          <div>
            <p className="text-lg font-semibold text-slate-900">{center.name}</p>
            <p className="text-xs text-slate-500">{center.address}</p>
            <p className="text-xs text-slate-500">
              {center.phone} · {center.email}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Fee Receipt</p>
          <p className="mt-1 font-mono text-sm font-semibold text-brand-900">{payment.receiptNo}</p>
          <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${remaining > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {remaining > 0 ? 'PARTIALLY PAID' : 'PAID'}
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-8 py-5 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-[13px]">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right font-medium text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>

      <table className="w-full overflow-hidden rounded-xl text-[13px]">
        <thead>
          <tr className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
            <th className="px-4 py-2.5 font-semibold">Description</th>
            <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr>
            <td className="px-4 py-2.5 text-slate-700">
              {payment.type}
              {payment.period ? ` — ${monthLabel(payment.period, true)}` : ''}
            </td>
            <td className="px-4 py-2.5 text-right text-slate-700">{formatPKR(payment.balanceBefore ?? payment.amountDue)}</td>
          </tr>
          <tr>
            <td className="px-4 py-2.5 font-semibold text-slate-900">Amount received ({payment.mode})</td>
            <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">{formatPKR(payment.amountPaid)}</td>
          </tr>
          <tr>
            <td className="px-4 py-2.5 text-slate-700">Remaining balance</td>
            <td className={`px-4 py-2.5 text-right font-medium ${remaining > 0 ? 'text-amber-700' : 'text-slate-700'}`}>{formatPKR(remaining)}</td>
          </tr>
        </tbody>
      </table>

      <div className="mt-5 grid gap-3 text-[13px] sm:grid-cols-2">
        <p className="text-slate-500">
          Next due date: <span className="font-semibold text-slate-800">{formatDate(payment.nextDueDate)}</span>
        </p>
        {payment.remarks && (
          <p className="text-slate-500 sm:text-right">
            Remarks: <span className="font-medium text-slate-700">{payment.remarks}</span>
          </p>
        )}
      </div>

      <div className="mt-10 flex items-end justify-between gap-6 text-xs text-slate-500">
        <div>
          <p>Received by: <span className="font-medium text-slate-700">{payment.receivedBy || '—'}</span></p>
          <p className="mt-0.5">Issued: {formatDateTime(payment.createdAt)}</p>
        </div>
        <div className="text-center">
          <div className="mb-1 h-px w-40 bg-slate-300" />
          Authorised signature
        </div>
      </div>
      <p className="mt-6 border-t border-dashed border-slate-300 pt-3 text-center text-[11px] text-slate-400">This is a computer-generated receipt. Thank you for your payment.</p>
    </div>
  );
});

export default FeeReceipt;
