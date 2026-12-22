import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '../../utils/format';
import EmptyState from './EmptyState';
import Pagination from './Pagination';

/**
 * Reusable responsive table.
 * columns: [{ key, header, render(row), sortable, align, className, hideOnMobile }]
 * controls: object returned by useTableControls (optional) for sorting + pagination
 */
export default function DataTable({ columns, rows, controls, onRowClick, empty, rowKey = (r) => r.id, dense = false, footer }) {
  const sort = controls?.sort;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead>
            <tr>
              {columns.map((col) => {
                const active = sort?.key === col.key;
                const SortIcon = active ? (sort.dir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
                return (
                  <th key={col.key} className={cn('table-th', col.align === 'right' && 'text-right', col.hideOnMobile && 'hidden md:table-cell', col.headerClassName)}>
                    {col.sortable && controls ? (
                      <button type="button" onClick={() => controls.toggleSort(col.key)} className={cn('inline-flex items-center gap-1 uppercase tracking-wider hover:text-slate-800', active && 'text-brand-800')}>
                        {col.header}
                        <SortIcon className={cn('h-3 w-3', !active && 'opacity-40')} />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-surface">
            {rows.map((row, idx) => (
              <tr
                key={rowKey(row, idx)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn('transition-colors hover:bg-slate-50/80', onRowClick && 'cursor-pointer')}
              >
                {columns.map((col) => (
                  <td key={col.key} className={cn('table-td', dense && 'py-2.5', col.align === 'right' && 'text-right', col.hideOnMobile && 'hidden md:table-cell', col.className)}>
                    {col.render ? col.render(row, idx) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer}
        </table>
      </div>
      {rows.length === 0 && (empty || <EmptyState title="No records found" message="Try changing your search or filters." />)}
      {controls && controls.total > 0 && <Pagination controls={controls} />}
    </div>
  );
}
