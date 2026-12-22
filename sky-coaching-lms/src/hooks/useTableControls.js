import { useEffect, useMemo, useState } from 'react';

/**
 * Search + sort + pagination for any list.
 * @param rows        array of records
 * @param searchFn    (row, query) => boolean
 * @param sortFns     { key: (row) => comparable }
 */
export function useTableControls(rows, { searchFn, sortFns = {}, initialSort = null, pageSize = 10 } = {}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(initialSort); // { key, dir: 'asc' | 'desc' }
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(pageSize);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchFn) return rows;
    return rows.filter((r) => searchFn(r, q));
  }, [rows, query, searchFn]);

  const sorted = useMemo(() => {
    if (!sort || !sortFns[sort.key]) return filtered;
    const get = sortFns[sort.key];
    const dir = sort.dir === 'desc' ? -1 : 1;
    return [...filtered].sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va ?? '').localeCompare(String(vb ?? ''), undefined, { numeric: true }) * dir;
    });
  }, [filtered, sort, sortFns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / perPage));
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  useEffect(() => setPage(1), [query, rows.length]);

  const pageRows = useMemo(() => sorted.slice((page - 1) * perPage, page * perPage), [sorted, page, perPage]);

  const toggleSort = (key) =>
    setSort((s) => (s?.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }));

  return { query, setQuery, sort, toggleSort, page, setPage, perPage, setPerPage, pageCount, rows: pageRows, allRows: sorted, total: sorted.length };
}
