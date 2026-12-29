import React, { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Loader2, Plus, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getPageSizeSpec } from '../constants';
import {
  downloadBatchCertificatesPdf,
  downloadExcelTemplate,
  parseExcelRecipients,
} from '../exportService';
import { BatchRecipientRow, CertificateField, CertificateTemplate } from '../types';

interface BatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: CertificateTemplate;
  fields: CertificateField[];
  exportDpi: number;
}

export function BatchModal({
  isOpen,
  onClose,
  template,
  fields,
  exportDpi,
}: BatchModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'paste' | 'excel'>('paste');
  const [pastedNames, setPastedNames] = useState('');
  const [rows, setRows] = useState<BatchRecipientRow[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [twoUpOnA4, setTwoUpOnA4] = useState(true);

  if (!isOpen) return null;

  const isA5 = template.pageSize === 'a5-landscape';
  const spec = getPageSizeSpec(template.pageSize);
  const sheetCount = isA5 && twoUpOnA4 ? Math.ceil(rows.length / 2) : rows.length;

  const activeFields = fields.filter((f) => f.visible);
  const primaryField = activeFields[0] || fields[0];

  const handleLoadFromPaste = () => {
    const names = pastedNames
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (names.length === 0) {
      toast.error('Please enter at least one name.');
      return;
    }

    const nextRows: BatchRecipientRow[] = names.map((name, index) => {
      const values: Record<string, string> = {};
      fields.forEach((field) => {
        values[field.key] = field.key === primaryField.key ? name : field.text;
      });
      return { id: `paste-${index}-${Date.now()}`, values };
    });

    setRows(nextRows);
    toast.success(`Loaded ${nextRows.length} recipient${nextRows.length > 1 ? 's' : ''}.`);
  };

  const handleExcelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const parsed = await parseExcelRecipients(file, fields);
      if (parsed.length === 0) {
        toast.error('No recipient rows found in the uploaded file.');
        return;
      }
      setRows(parsed);
      toast.success(`Imported ${parsed.length} rows from Excel.`);
    } catch (error) {
      console.error('Failed to parse Excel recipients:', error);
      toast.error('Could not read the Excel file. Please use the sample template.');
    }
  };

  const handleGeneratePdf = async () => {
    if (rows.length === 0) {
      toast.error('Add recipients first before exporting.');
      return;
    }

    setIsGenerating(true);
    setProgress({ current: 0, total: rows.length });
    try {
      await downloadBatchCertificatesPdf(
        template,
        fields,
        rows,
        `${template.name}_batch_${rows.length}`,
        exportDpi,
        (current, total) => setProgress({ current, total }),
        isA5 && twoUpOnA4
      );
      toast.success(
        isA5 && twoUpOnA4
          ? `Exported ${rows.length} A5 cards on ${sheetCount} A4 sheet${sheetCount === 1 ? '' : 's'}.`
          : `Exported ${rows.length} ${spec.shortLabel} pages to PDF.`
      );
    } catch (error) {
      console.error('Batch certificate PDF export failed:', error);
      toast.error('Failed to generate batch PDF. Please try again.');
    } finally {
      setIsGenerating(false);
      setProgress(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Batch PDF Export
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {template.name} · {spec.shortLabel} · {exportDpi} DPI
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Segmented mode switcher + A5 2-up option */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setMode('paste')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'paste'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Paste Names
              </button>
              <button
                type="button"
                onClick={() => setMode('excel')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'excel'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Import Excel (.xlsx)
              </button>
            </div>

            {isA5 && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={twoUpOnA4}
                  onChange={(e) => setTwoUpOnA4(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                2 cards per A4 Portrait sheet
              </label>
            )}
          </div>

          {mode === 'paste' ? (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Enter one value per line for “{primaryField?.label}” (other fields keep their current values)
              </label>
              <textarea
                rows={5}
                value={pastedNames}
                onChange={(e) => setPastedNames(e.target.value)}
                placeholder={'Mg Aung Kyaw\nMa Su Myat Noe\nDaw Hla Hla'}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleLoadFromPaste}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus size={14} /> Load List
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => downloadExcelTemplate(fields, template.name)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet size={15} className="text-emerald-600" />
                Download Sample Excel
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload size={15} />
                Upload Excel / CSV
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleExcelUpload}
              />
            </div>
          )}

          {/* Recipient preview table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Preview Queue ({rows.length} pages)
              </h3>
              {rows.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRows([])}
                  className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {rows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No recipients loaded yet. Paste names above or import an Excel file.
              </div>
            ) : (
              <div className="max-h-60 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2 font-semibold w-10">#</th>
                      {activeFields.map((field) => (
                        <th key={field.id} className="px-3 py-2 font-semibold">
                          {field.label}
                        </th>
                      ))}
                      <th className="px-3 py-2 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((row, index) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2 text-slate-400 tabular-nums">{index + 1}</td>
                        {activeFields.map((field) => (
                          <td
                            key={field.id}
                            className="px-3 py-2 text-slate-800 dark:text-slate-200 max-w-[200px] truncate"
                          >
                            {row.values[field.key] || '-'}
                          </td>
                        ))}
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                            aria-label="Remove recipient"
                            className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 px-6 py-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isGenerating && progress
              ? `Rendering card ${progress.current} of ${progress.total}...`
              : isA5 && twoUpOnA4
                ? `${rows.length} card${rows.length === 1 ? '' : 's'} → ${sheetCount} A4 sheet${sheetCount === 1 ? '' : 's'}`
                : `${rows.length} ${spec.shortLabel} page${rows.length === 1 ? '' : 's'} ready`}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleGeneratePdf}
              disabled={rows.length === 0 || isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Download size={14} />
              )}
              {isGenerating ? 'Generating PDF...' : 'Download Combined PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
