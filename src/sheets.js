import Papa from 'papaparse';

export async function readRows(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose a file smaller than 5 MB.');
  let data;
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import('read-excel-file/browser');
    data = await readSheet(file, 1);
  } else if (/\.csv$/i.test(file.name)) {
    const parsed = Papa.parse(await file.text(), { delimiter: ',' });
    if (parsed.errors.length) throw new Error('Check the quotes in your CSV file.');
    data = parsed.data;
  } else throw new Error('Choose a CSV or XLSX file.');
  const keys = data.shift()?.map(cell => String(cell || '').trim().toLowerCase().split(/[ (]/)[0]);
  if (!keys?.includes('original_url')) throw new Error('Include an original_url column in the first row.');
  const rows = data.map((values, index) => {
    const fields = Object.fromEntries(keys.map((key, i) => [key, String(values[i] ?? '').trim()]));
    return { row: index + 2, url: fields.original_url, fields };
  }).filter(row => Object.values(row.fields).some(Boolean));
  if (!rows.length) throw new Error('Add at least one URL below the header.');
  return rows;
}

export function exportResults(rows) {
  const csv = Papa.unparse(rows.map(r => ({
    row: r.row, original_url: r.url, title: r.item?.title || r.title,
    status: r.error ? 'Failed' : r.reused ? 'Reused' : 'Created',
    output: r.item?.address || '', reason: r.reason || '', error: r.error || '',
  })), { escapeFormulae: true });
  download(new Blob(['\uFEFF',csv], {type:'text/csv;charset=utf-8'}), 'loaflink-results.csv');
}
export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
