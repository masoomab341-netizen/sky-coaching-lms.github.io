export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Generate the next sequential code such as SCC-2026-0021 or RCP-2026-00045.
 * Looks at existing codes so numbers never repeat, even after deletions.
 */
export function nextSequentialCode(existingCodes, prefix, digits = 4, year = new Date().getFullYear()) {
  const head = `${prefix}-${year}-`;
  const max = existingCodes
    .filter((c) => typeof c === 'string' && c.startsWith(head))
    .map((c) => Number(c.slice(head.length)) || 0)
    .reduce((a, b) => Math.max(a, b), 0);
  return `${head}${String(max + 1).padStart(digits, '0')}`;
}
