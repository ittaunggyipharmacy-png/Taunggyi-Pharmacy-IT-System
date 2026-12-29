import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { getPageSizeSpec } from './constants';
import { BatchRecipientRow, CertificateField, CertificateTemplate } from './types';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load certificate background image.'));
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidthPx: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      lines.push('');
      continue;
    }

    const words = paragraph.split(/\s+/);
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidthPx) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }

    // Fallback character-level wrap for long unbroken strings (e.g., Myanmar phrases without spaces)
    if (ctx.measureText(currentLine).width > maxWidthPx && currentLine.length > 1) {
      let chunk = '';
      for (const char of Array.from(currentLine)) {
        const test = chunk + char;
        if (ctx.measureText(test).width > maxWidthPx && chunk) {
          lines.push(chunk);
          chunk = char;
        } else {
          chunk = test;
        }
      }
      if (chunk) lines.push(chunk);
    } else {
      lines.push(currentLine);
    }
  }

  return lines;
}

export async function renderCertificateCanvas(
  template: CertificateTemplate,
  fields: CertificateField[],
  dpi: number = 200,
  overrideValues?: Record<string, string>
): Promise<HTMLCanvasElement> {
  // Wait for custom web fonts (including Myanmar & Serif faces) before drawing
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const spec = getPageSizeSpec(template.pageSize);
  const widthPx = Math.round((spec.mm.width / 25.4) * dpi);
  const heightPx = Math.round((spec.mm.height / 25.4) * dpi);
  const ptToPx = widthPx / spec.pt.width;

  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, widthPx, heightPx);

  const bgImage = await loadImage(template.backgroundUrl);
  // Draw background using object-contain logic so Photoshop borders are never clipped
  const imgRatio = bgImage.naturalWidth / (bgImage.naturalHeight || 1);
  const pageRatio = widthPx / heightPx;
  let drawW = widthPx;
  let drawH = heightPx;
  let offsetX = 0;
  let offsetY = 0;
  if (imgRatio > pageRatio) {
    drawH = widthPx / imgRatio;
    offsetY = (heightPx - drawH) / 2;
  } else if (imgRatio < pageRatio) {
    drawW = heightPx * imgRatio;
    offsetX = (widthPx - drawW) / 2;
  }
  ctx.drawImage(bgImage, offsetX, offsetY, drawW, drawH);

  for (const field of fields) {
    if (!field.visible) continue;
    const rawValue = overrideValues && field.key in overrideValues ? overrideValues[field.key] : field.text;
    const text = String(rawValue ?? '').trim();
    if (!text) continue;

    const fontPx = field.fontSize * ptToPx;
    const lineHeightPx = fontPx * 1.3;
    const maxWidthPx = Math.max(40, (field.maxWidth / 100) * widthPx);
    const anchorX = (field.x / 100) * widthPx;
    const centerY = (field.y / 100) * heightPx;

    ctx.save();
    ctx.font = `${field.fontStyle} ${field.fontWeight} ${fontPx}px ${field.fontFamily}`;
    ctx.fillStyle = field.color;
    ctx.textAlign = field.align;
    ctx.textBaseline = 'middle';

    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${field.letterSpacing * ptToPx}px`;
    }

    const lines = wrapTextLines(ctx, text, maxWidthPx);
    const startY = centerY - ((lines.length - 1) * lineHeightPx) / 2;

    lines.forEach((line, index) => {
      ctx.fillText(line, anchorX, startY + index * lineHeightPx);
    });
    ctx.restore();
  }

  return canvas;
}

export function sanitizeFileName(name: string): string {
  return (
    name
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, '_')
      .slice(0, 60) || 'certificate'
  );
}

export async function downloadCertificatePng(
  template: CertificateTemplate,
  fields: CertificateField[],
  fileName: string,
  dpi: number = 200
): Promise<void> {
  const canvas = await renderCertificateCanvas(template, fields, dpi);
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${sanitizeFileName(fileName)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function drawCutLine(pdf: jsPDF) {
  pdf.setDrawColor(210, 210, 210);
  pdf.setLineWidth(0.25);
  pdf.setLineDashPattern([2, 2], 0);
  pdf.line(0, 148.5, 210, 148.5);
  pdf.setLineDashPattern([], 0);
}

export async function downloadCertificatePdf(
  template: CertificateTemplate,
  fields: CertificateField[],
  fileName: string,
  dpi: number = 200,
  twoUpOnA4: boolean = false
): Promise<void> {
  const canvas = await renderCertificateCanvas(template, fields, dpi);
  const imgData = canvas.toDataURL('image/jpeg', 0.96);

  if (twoUpOnA4 && template.pageSize === 'a5-landscape') {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 148);
    drawCutLine(pdf);
    pdf.addImage(imgData, 'JPEG', 0, 149, 210, 148);
    pdf.save(`${sanitizeFileName(fileName)}_2up_A4.pdf`);
    return;
  }

  const spec = getPageSizeSpec(template.pageSize);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [spec.mm.width, spec.mm.height],
    compress: true,
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, spec.mm.width, spec.mm.height);
  pdf.save(`${sanitizeFileName(fileName)}.pdf`);
}

export async function downloadBatchCertificatesPdf(
  template: CertificateTemplate,
  fields: CertificateField[],
  rows: BatchRecipientRow[],
  fileName: string,
  dpi: number = 200,
  onProgress?: (current: number, total: number) => void,
  twoUpOnA4: boolean = false
): Promise<void> {
  const useTwoUp = twoUpOnA4 && template.pageSize === 'a5-landscape';
  const spec = getPageSizeSpec(template.pageSize);
  const pdf = new jsPDF({
    orientation: useTwoUp ? 'portrait' : 'landscape',
    unit: 'mm',
    format: useTwoUp ? 'a4' : [spec.mm.width, spec.mm.height],
    compress: true,
  });

  for (let i = 0; i < rows.length; i++) {
    const canvas = await renderCertificateCanvas(template, fields, dpi, rows[i].values);
    const imgData = canvas.toDataURL('image/jpeg', 0.95);

    if (useTwoUp) {
      const slot = i % 2;
      if (i > 0 && slot === 0) pdf.addPage('a4', 'portrait');
      const offsetY = slot === 0 ? 0 : 149;
      pdf.addImage(imgData, 'JPEG', 0, offsetY, 210, 148);
      if (slot === 0) drawCutLine(pdf);
    } else {
      if (i > 0) pdf.addPage([spec.mm.width, spec.mm.height], 'landscape');
      pdf.addImage(imgData, 'JPEG', 0, 0, spec.mm.width, spec.mm.height);
    }

    onProgress?.(i + 1, rows.length);
    // Yield briefly so the UI progress indicator repaints on large batches
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  pdf.save(`${sanitizeFileName(fileName)}.pdf`);
}

export async function printCertificate(
  template: CertificateTemplate,
  fields: CertificateField[],
  dpi: number = 200,
  twoUpOnA4: boolean = false
): Promise<void> {
  const canvas = await renderCertificateCanvas(template, fields, dpi);
  const imgData = canvas.toDataURL('image/jpeg', 0.96);
  const useTwoUp = twoUpOnA4 && template.pageSize === 'a5-landscape';
  const spec = getPageSizeSpec(template.pageSize);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '-9999px';
  iframe.style.bottom = '-9999px';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    throw new Error('Could not prepare print frame.');
  }

  if (useTwoUp) {
    doc.write(`
      <html>
        <head>
          <title>Print 2× A5 Cards on A4</title>
          <style>
            @page { size: A4 portrait; margin: 0; }
            html, body { margin: 0; padding: 0; background: #ffffff; }
            .sheet { width: 210mm; height: 297mm; display: flex; flex-direction: column; justify-content: space-between; }
            img { width: 210mm; height: 148mm; display: block; object-fit: contain; }
            .cut { border-top: 0.4mm dashed #cbd5e1; width: 210mm; height: 0; }
          </style>
        </head>
        <body>
          <div class="sheet">
            <img src="${imgData}" alt="Card 1" />
            <div class="cut"></div>
            <img src="${imgData}" alt="Card 2" />
          </div>
        </body>
      </html>
    `);
  } else {
    doc.write(`
      <html>
        <head>
          <title>Print (${spec.shortLabel})</title>
          <style>
            @page { size: ${spec.printSizeCss}; margin: 0; }
            html, body { margin: 0; padding: 0; background: #ffffff; }
            img { width: ${spec.mm.width}mm; height: ${spec.mm.height}mm; display: block; object-fit: contain; }
          </style>
        </head>
        <body>
          <img src="${imgData}" alt="Card" />
        </body>
      </html>
    `);
  }
  doc.close();

  const imgs = Array.from(doc.querySelectorAll('img'));
  let loadedCount = 0;
  const triggerPrint = () => {
    loadedCount += 1;
    if (loadedCount < imgs.length) return;
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 2000);
  };
  imgs.forEach((img) => {
    if (img.complete) triggerPrint();
    else img.onload = triggerPrint;
  });
}

export function downloadExcelTemplate(fields: CertificateField[], templateName: string): void {
  const activeFields = fields.filter((f) => f.visible);
  const headers = activeFields.map((f) => f.label);
  const sampleRow = activeFields.map((f) => f.text);

  const sheet = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
  sheet['!cols'] = headers.map((h) => ({ wch: Math.max(18, h.length + 6) }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Recipients');
  XLSX.writeFile(workbook, `${sanitizeFileName(templateName)}_recipients_sample.xlsx`);
}

export async function parseExcelRecipients(
  file: File,
  fields: CertificateField[]
): Promise<BatchRecipientRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) return [];

  const matrix = XLSX.utils.sheet_to_json<string[]>(firstSheet, {
    header: 1,
    defval: '',
    raw: false,
  });
  if (matrix.length < 2) return [];

  const headerRow = matrix[0].map((h) => String(h || '').trim().toLowerCase());
  const activeFields = fields.filter((f) => f.visible);

  // Match each field to a column by label, key, or fallback positional index
  const fieldColIndex: Record<string, number> = {};
  activeFields.forEach((field, idx) => {
    const labelIdx = headerRow.indexOf(field.label.trim().toLowerCase());
    const keyIdx = headerRow.indexOf(field.key.trim().toLowerCase());
    if (labelIdx !== -1) fieldColIndex[field.key] = labelIdx;
    else if (keyIdx !== -1) fieldColIndex[field.key] = keyIdx;
    else if (idx < headerRow.length) fieldColIndex[field.key] = idx;
  });

  const rows: BatchRecipientRow[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const rawRow = matrix[r];
    if (!rawRow || rawRow.every((cell) => !String(cell ?? '').trim())) continue;

    const values: Record<string, string> = {};
    for (const field of fields) {
      const col = fieldColIndex[field.key];
      values[field.key] = col !== undefined ? String(rawRow[col] ?? '').trim() : field.text;
    }

    rows.push({
      id: `row-${r}-${Date.now()}`,
      values,
    });
  }

  return rows;
}
