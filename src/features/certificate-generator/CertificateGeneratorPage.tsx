import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Maximize,
  Printer,
  Save,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  BUILT_IN_TEMPLATE,
  BUILT_IN_TEMPLATES,
  CERTIFICATE_FONTS,
  EXPORT_DPI_OPTIONS,
  getPageSizeSpec,
  slugifyFieldKey,
} from './constants';
import {
  downloadCertificatePdf,
  downloadCertificatePng,
  printCertificate,
} from './exportService';
import { deleteTemplate, loadSavedTemplates, saveTemplate } from './templateStorage';
import { CertificateField, CertificatePageSize, CertificateTemplate } from './types';
import { CertificateCanvas } from './components/CertificateCanvas';
import { TemplateSidebar } from './components/TemplateSidebar';
import { FieldInspector } from './components/FieldInspector';
import { BatchModal } from './components/BatchModal';

export function CertificateGeneratorPage() {
  const [savedTemplates, setSavedTemplates] = useState<CertificateTemplate[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(BUILT_IN_TEMPLATE.id);
  const [fields, setFields] = useState<CertificateField[]>(() =>
    BUILT_IN_TEMPLATE.fields.map((f) => ({ ...f }))
  );
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(
    BUILT_IN_TEMPLATE.fields[0]?.id ?? null
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [zoom, setZoom] = useState(0.65);
  const [exportDpi, setExportDpi] = useState<number>(200);
  const [twoUpOnA4, setTwoUpOnA4] = useState(true);
  const [isExporting, setIsExporting] = useState<'png' | 'pdf' | 'print' | null>(null);
  const [isBatchOpen, setIsBatchOpen] = useState(false);

  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const allTemplates = useMemo(
    () => [...BUILT_IN_TEMPLATES.slice(0, 2), ...savedTemplates, ...BUILT_IN_TEMPLATES.slice(2)],
    [savedTemplates]
  );

  const activeTemplate = useMemo(
    () => allTemplates.find((t) => t.id === activeTemplateId) || BUILT_IN_TEMPLATE,
    [allTemplates, activeTemplateId]
  );

  const activeSpec = getPageSizeSpec(activeTemplate.pageSize);
  const isA5Active = activeTemplate.pageSize === 'a5-landscape';

  // Load persisted templates from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    loadSavedTemplates()
      .then((rows) => {
        if (!mounted) return;
        setSavedTemplates(rows);
        if (rows.length > 0) {
          setActiveTemplateId(rows[0].id);
          setFields(rows[0].fields);
          setSelectedFieldId(rows[0].fields[0]?.id ?? null);
        }
      })
      .finally(() => {
        if (mounted) setIsLoadingTemplates(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleFitScreen = useCallback(() => {
    const container = canvasContainerRef.current;
    if (!container) return;
    const availW = Math.max(120, container.clientWidth - 48);
    const availH = Math.max(120, container.clientHeight - 48);
    const fitScale = Math.min(
      availW / activeSpec.previewPx.width,
      availH / activeSpec.previewPx.height
    );
    const clamped = Math.max(0.25, Math.min(1.4, Math.floor(fitScale * 100) / 100));
    setZoom(clamped);
  }, [activeSpec.previewPx.width, activeSpec.previewPx.height]);

  useEffect(() => {
    const timer = setTimeout(handleFitScreen, 120);
    window.addEventListener('resize', handleFitScreen);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleFitScreen);
    };
  }, [handleFitScreen, isLoadingTemplates]);

  // Arrow-key precision nudging when a field is selected outside text inputs
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!selectedFieldId) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const step = event.shiftKey ? 1 : 0.2;
      let dx = 0;
      let dy = 0;
      if (event.key === 'ArrowLeft') dx = -step;
      else if (event.key === 'ArrowRight') dx = step;
      else if (event.key === 'ArrowUp') dy = -step;
      else if (event.key === 'ArrowDown') dy = step;
      else return;

      event.preventDefault();
      setFields((prev) =>
        prev.map((field) =>
          field.id === selectedFieldId
            ? {
                ...field,
                x: Math.round(Math.max(0, Math.min(100, field.x + dx)) * 10) / 10,
                y: Math.round(Math.max(0, Math.min(100, field.y + dy)) * 10) / 10,
              }
            : field
        )
      );
      setHasUnsavedChanges(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFieldId]);

  const handleSelectTemplate = (template: CertificateTemplate) => {
    setActiveTemplateId(template.id);
    setFields(template.fields.map((f) => ({ ...f })));
    setSelectedFieldId(template.fields[0]?.id ?? null);
    setHasUnsavedChanges(false);
  };

  const handleUploadTemplate = async (file: File, pageSize: CertificatePageSize) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a PNG, JPG, or WebP image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const backgroundUrl = String(reader.result || '');
      if (!backgroundUrl) return;

      const baseName = file.name.replace(/\.[^/.]+$/, '').trim() || 'New Design';
      const now = new Date().toISOString();
      const newTemplate: CertificateTemplate = {
        id: `cert-${Date.now()}`,
        name: baseName,
        pageSize,
        backgroundUrl,
        fields: fields.map((f) => ({ ...f })),
        createdAt: now,
        updatedAt: now,
      };

      try {
        await saveTemplate(newTemplate);
        setSavedTemplates((prev) => [newTemplate, ...prev]);
        setActiveTemplateId(newTemplate.id);
        setHasUnsavedChanges(false);
        toast.success(`Saved "${baseName}" design locally.`);
      } catch (error) {
        console.error('Failed to save certificate design:', error);
        toast.error('Could not save the design image in browser storage.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveLayout = async () => {
    const now = new Date().toISOString();
    if (activeTemplate.isBuiltIn) {
      // Save a personal editable copy when modifying the built-in sample template
      const copyTemplate: CertificateTemplate = {
        id: `cert-${Date.now()}`,
        name: `${activeTemplate.name.replace(' (Sample)', '')} (Custom)`,
        pageSize: activeTemplate.pageSize || 'a4-landscape',
        backgroundUrl: activeTemplate.backgroundUrl,
        fields: fields.map((f) => ({ ...f })),
        createdAt: now,
        updatedAt: now,
      };
      try {
        await saveTemplate(copyTemplate);
        setSavedTemplates((prev) => [copyTemplate, ...prev]);
        setActiveTemplateId(copyTemplate.id);
        setHasUnsavedChanges(false);
        toast.success('Saved custom layout copy.');
      } catch (error) {
        console.error('Failed to save custom layout:', error);
        toast.error('Unable to save layout.');
      }
      return;
    }

    const updated: CertificateTemplate = {
      ...activeTemplate,
      fields: fields.map((f) => ({ ...f })),
      updatedAt: now,
    };

    try {
      await saveTemplate(updated);
      setSavedTemplates((prev) => [
        updated,
        ...prev.filter((t) => t.id !== updated.id),
      ]);
      setHasUnsavedChanges(false);
      toast.success('Layout saved.');
    } catch (error) {
      console.error('Failed to save layout:', error);
      toast.error('Unable to save layout.');
    }
  };

  const handleRenameTemplate = async (templateId: string, name: string) => {
    const target = savedTemplates.find((t) => t.id === templateId);
    if (!target) return;
    const updated = { ...target, name, updatedAt: new Date().toISOString() };
    try {
      await saveTemplate(updated);
      setSavedTemplates((prev) => prev.map((t) => (t.id === templateId ? updated : t)));
      toast.success('Template renamed.');
    } catch (error) {
      console.error('Failed to rename template:', error);
      toast.error('Unable to rename template.');
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    try {
      await deleteTemplate(templateId);
      const remaining = savedTemplates.filter((t) => t.id !== templateId);
      setSavedTemplates(remaining);
      if (activeTemplateId === templateId) {
        const next = remaining[0] || BUILT_IN_TEMPLATE;
        setActiveTemplateId(next.id);
        setFields(next.fields.map((f) => ({ ...f })));
        setSelectedFieldId(next.fields[0]?.id ?? null);
        setHasUnsavedChanges(false);
      }
      toast.success('Template deleted.');
    } catch (error) {
      console.error('Failed to delete template:', error);
      toast.error('Unable to delete template.');
    }
  };

  const handleMoveField = useCallback((fieldId: string, x: number, y: number) => {
    setFields((prev) => prev.map((f) => (f.id === fieldId ? { ...f, x, y } : f)));
    setHasUnsavedChanges(true);
  }, []);

  const handleUpdateField = (fieldId: string, updates: Partial<CertificateField>) => {
    setFields((prev) =>
      prev.map((field) => {
        if (field.id !== fieldId) return field;
        const next = { ...field, ...updates };
        if (updates.label !== undefined && field.id !== 'field-name') {
          next.key = slugifyFieldKey(updates.label);
        }
        return next;
      })
    );
    setHasUnsavedChanges(true);
  };

  const handleAddField = () => {
    const index = fields.length + 1;
    const label = `Custom Text ${index}`;
    const newField: CertificateField = {
      id: `field-${Date.now()}`,
      key: slugifyFieldKey(label),
      label,
      text: 'New text',
      x: 50,
      y: 50,
      maxWidth: 45,
      fontSize: 16,
      fontFamily: CERTIFICATE_FONTS[1].value,
      fontWeight: '600',
      fontStyle: 'normal',
      color: '#1e293b',
      align: 'center',
      letterSpacing: 0,
      visible: true,
    };
    setFields((prev) => [...prev, newField]);
    setSelectedFieldId(newField.id);
    setHasUnsavedChanges(true);
  };

  const handleDeleteField = (fieldId: string) => {
    setFields((prev) => {
      const next = prev.filter((f) => f.id !== fieldId);
      if (selectedFieldId === fieldId) {
        setSelectedFieldId(next[0]?.id ?? null);
      }
      return next;
    });
    setHasUnsavedChanges(true);
  };

  const getExportBaseName = () => {
    const primary = fields.find((f) => f.visible && f.text.trim())?.text || activeTemplate.name;
    return `${activeTemplate.name}_${primary}`;
  };

  const handleExport = async (format: 'png' | 'pdf' | 'print') => {
    setIsExporting(format);
    try {
      const baseName = getExportBaseName();
      if (format === 'png') {
        await downloadCertificatePng(activeTemplate, fields, baseName, exportDpi);
        toast.success(`${activeSpec.shortLabel} PNG downloaded.`);
      } else if (format === 'pdf') {
        const useTwoUp = isA5Active && twoUpOnA4;
        await downloadCertificatePdf(activeTemplate, fields, baseName, exportDpi, useTwoUp);
        toast.success(
          useTwoUp
            ? '2-Up A4 PDF (2 × A5 cards) downloaded.'
            : `${activeSpec.shortLabel} PDF downloaded.`
        );
      } else {
        await printCertificate(activeTemplate, fields, exportDpi, isA5Active && twoUpOnA4);
      }
    } catch (error) {
      console.error(`Certificate ${format} export failed:`, error);
      toast.error(`Failed to ${format === 'print' ? 'print' : `export ${format.toUpperCase()}`}.`);
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <section className="space-y-4">
      {/* Header & primary export actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Certificate & Card Generator
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {activeSpec.label} · Drag fields on the canvas and export without Photoshop
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveLayout}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hasUnsavedChanges
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Save size={14} />
            {hasUnsavedChanges ? 'Save Layout *' : 'Save Layout'}
          </button>

          <button
            type="button"
            onClick={() => setIsBatchOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-600" />
            Batch PDF
          </button>

          <button
            type="button"
            onClick={() => handleExport('png')}
            disabled={isExporting !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting === 'png' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <ImageIcon size={14} />
            )}
            PNG
          </button>

          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={isExporting !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting === 'pdf' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            PDF
          </button>

          <button
            type="button"
            onClick={() => handleExport('print')}
            disabled={isExporting !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting === 'print' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Printer size={14} />
            )}
            Print
          </button>
        </div>
      </div>

      {/* Main 3-column workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[240px_minmax(0,1fr)_280px] gap-4 items-start">
        {/* Left: Saved designs */}
        <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          {isLoadingTemplates ? (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <Loader2 size={20} className="animate-spin" />
            </div>
          ) : (
            <TemplateSidebar
              templates={allTemplates}
              activeTemplateId={activeTemplate.id}
              onSelectTemplate={handleSelectTemplate}
              onUploadTemplate={handleUploadTemplate}
              onRenameTemplate={handleRenameTemplate}
              onDeleteTemplate={handleDeleteTemplate}
            />
          )}
        </aside>

        {/* Center: Live A4 Landscape Canvas */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate max-w-[200px] font-medium text-slate-900 dark:text-slate-100">
                {activeTemplate.name}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <select
                aria-label="Export resolution"
                value={exportDpi}
                onChange={(e) => setExportDpi(Number(e.target.value))}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                {EXPORT_DPI_OPTIONS.map((opt) => (
                  <option key={opt.dpi} value={opt.dpi}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {isA5Active && (
                <label className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0">
                  <input
                    type="checkbox"
                    checked={twoUpOnA4}
                    onChange={(e) => setTwoUpOnA4(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  2× on A4
                </label>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Zoom Out"
                onClick={() => setZoom((z) => Math.max(0.25, Math.round((z - 0.1) * 100) / 100))}
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomOut size={15} />
              </button>
              <span className="w-11 text-center text-xs font-medium tabular-nums text-slate-700 dark:text-slate-200">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                title="Zoom In"
                onClick={() => setZoom((z) => Math.min(1.8, Math.round((z + 0.1) * 100) / 100))}
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomIn size={15} />
              </button>
              <button
                type="button"
                onClick={handleFitScreen}
                className="ml-1 inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize size={12} /> Fit
              </button>
            </div>
          </div>

          <div className="h-[calc(100vh-290px)] min-h-[460px] max-h-[760px] flex flex-col">
            <CertificateCanvas
              backgroundUrl={activeTemplate.backgroundUrl}
              pageSize={activeTemplate.pageSize}
              fields={fields}
              selectedFieldId={selectedFieldId}
              zoom={zoom}
              onSelectField={setSelectedFieldId}
              onMoveField={handleMoveField}
              onZoomChange={setZoom}
              containerRef={canvasContainerRef}
            />
          </div>
        </div>

        {/* Right: Field values & typography inspector */}
        <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
          <FieldInspector
            fields={fields}
            selectedFieldId={selectedFieldId}
            onSelectField={setSelectedFieldId}
            onUpdateField={handleUpdateField}
            onAddField={handleAddField}
            onDeleteField={handleDeleteField}
          />
        </aside>
      </div>

      <BatchModal
        isOpen={isBatchOpen}
        onClose={() => setIsBatchOpen(false)}
        template={activeTemplate}
        fields={fields}
        exportDpi={exportDpi}
      />
    </section>
  );
}
