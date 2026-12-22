// Frontend-only export helpers: CSV (opens in Excel) and printing.

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * columns: [{ header, value: (row) => any }]
 */
export function exportCSV(filename, columns, rows) {
  const lines = [columns.map((c) => csvCell(c.header)).join(',')];
  rows.forEach((row) => lines.push(columns.map((c) => csvCell(c.value(row))).join(',')));
  // BOM so Excel opens UTF-8 correctly
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Print one DOM element in isolation (receipts, reports) using a hidden iframe.
 * The app's stylesheets are copied so the printout matches the screen.
 */
export function printElement(element, title = 'Print') {
  if (!element) return;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(iframe);

  const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((node) => node.outerHTML)
    .join('\n');

  const doc = iframe.contentDocument;
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>${styles}
    <style>body{background:#fff;padding:24px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.no-print{display:none!important}</style>
    </head><body>${element.outerHTML}</body></html>`);
  doc.close();

  const run = () => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 1500);
  };
  // give the copied styles a moment to apply
  setTimeout(run, 350);
}
