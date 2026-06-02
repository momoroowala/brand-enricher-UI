// Parses uploaded CSV / XLSX into { headers, rows }. SheetJS handles both.
// Lazy-imported so the ~400KB xlsx lib stays out of the initial bundle.

export interface ParsedFile {
  headers: string[];
  rows: string[][];
}

export async function parseFile(file: File): Promise<ParsedFile> {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
    header: 1,
    blankrows: false,
    defval: '',
    raw: false,
  });
  if (!matrix.length) return { headers: [], rows: [] };

  const headers = (matrix[0] as unknown[]).map((c, i) =>
    String(c ?? '').trim() || `Column ${i + 1}`,
  );
  const rows = matrix.slice(1).map((r) => {
    const row = r as unknown[];
    return headers.map((_, i) => String(row[i] ?? '').trim());
  });
  return { headers, rows };
}
