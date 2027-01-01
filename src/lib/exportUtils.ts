import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import * as XLSX from 'xlsx';

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportToTxt(content: string, filename: string): void {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, filename.endsWith('.txt') ? filename : `${filename}.txt`);
}

export function exportToCsv(rows: Record<string, string | number | boolean | null | undefined>[], filename: string): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(',')),
  ].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportToExcel(
  rows: Record<string, string | number | boolean | null | undefined>[],
  sheetName: string,
  filename: string
): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function exportToDocx(
  title: string,
  bodyText: string,
  filename: string,
  isRtl = true
): Promise<void> {
  const lines = bodyText.split(/\r?\n/);
  const paragraphs: Paragraph[] = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.HEADING_1,
      bidirectional: isRtl,
      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
      spacing: { after: 240 },
    }),
    new Paragraph({
      bidirectional: isRtl,
      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `WISAM SERVICES — ${new Date().toLocaleDateString(isRtl ? 'ar-IQ' : 'en-US')}`,
          color: '64748B',
          size: 20,
        }),
      ],
    }),
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      paragraphs.push(new Paragraph({ text: '', spacing: { after: 80 } }));
      continue;
    }
    const isHeading = trimmed.startsWith('## ') || trimmed.startsWith('# ');
    const cleanText = trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, '');
    paragraphs.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
        heading: isHeading ? HeadingLevel.HEADING_2 : undefined,
        spacing: { after: 110, line: 340 },
        children: [
          new TextRun({
            text: cleanText,
            bold: isHeading,
            size: isHeading ? 26 : 24,
            font: 'Arial',
            rightToLeft: isRtl,
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 },
          },
        },
        children: paragraphs,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, filename.endsWith('.docx') ? filename : `${filename}.docx`);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates an Arabic RTL-perfect print/PDF sheet via hidden iframe (avoids window.open popup blocks).
 */
export function printDocumentHtml(title: string, bodyHtmlSafe: string, isRtl = true): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
<html lang="${isRtl ? 'ar' : 'en'}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 18mm; }
    body { font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif; color: #0f172a; line-height: 1.7; font-size: 13px; margin: 0; padding: 0; }
    .brand-bar { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 20px; }
    .brand-name { font-size: 16px; font-weight: 700; color: #0f172a; }
    .brand-meta { font-size: 11px; color: #64748b; }
    h1 { font-size: 20px; margin: 0 0 12px 0; color: #0f172a; }
    h2 { font-size: 15px; margin: 18px 0 8px 0; color: #1e3a8a; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: ${isRtl ? 'right' : 'left'}; font-size: 12px; }
    th { background: #f1f5f9; font-weight: 700; }
    .pre-content { white-space: pre-wrap; font-size: 13px; }
    .card-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 12px 0; }
    .cert-frame { border: 6px double #1e3a8a; padding: 48px 36px; text-align: center; min-height: 460px; }
    .footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="brand-bar">
    <div class="brand-name">WISAM SERVICES — منصة وسام للخدمات الإلكترونية</div>
    <div class="brand-meta">${escapeHtml(new Date().toLocaleDateString(isRtl ? 'ar-IQ' : 'en-US'))}</div>
  </div>
  ${bodyHtmlSafe}
  <div class="footer">
    <span>WISAM SERVICES · كل خدماتك الرقمية في مكان واحد</span>
    <span>${escapeHtml(title)}</span>
  </div>
</body>
</html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  }, 450);
}

export function printPlainTextAsPdf(title: string, text: string, isRtl = true): void {
  const safeHtml = `<h1>${escapeHtml(title)}</h1><div class="pre-content">${escapeHtml(text)}</div>`;
  printDocumentHtml(title, safeHtml, isRtl);
}

export function printTableAsPdf(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  summaryHtmlSafe?: string,
  isRtl = true
): void {
  const headHtml = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const bodyHtml = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(String(cell ?? ''))}</td>`).join('')}</tr>`)
    .join('');
  printDocumentHtml(
    title,
    `<h1>${escapeHtml(title)}</h1>${summaryHtmlSafe || ''}<table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`,
    isRtl
  );
}

export function formatIqd(amount: number, lang: 'ar' | 'en' = 'ar'): string {
  const formatted = Number(amount || 0).toLocaleString('en-US');
  return lang === 'ar' ? `${formatted} د.ع` : `${formatted} IQD`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
