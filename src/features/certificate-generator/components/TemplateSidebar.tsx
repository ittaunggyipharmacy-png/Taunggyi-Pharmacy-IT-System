import React, { useRef, useState } from 'react';
import { Check, FileImage, Pencil, Trash2, Upload, X } from 'lucide-react';
import { getPageSizeSpec } from '../constants';
import { CertificatePageSize, CertificateTemplate } from '../types';

interface TemplateSidebarProps {
  templates: CertificateTemplate[];
  activeTemplateId: string;
  onSelectTemplate: (template: CertificateTemplate) => void;
  onUploadTemplate: (file: File, pageSize: CertificatePageSize) => void;
  onRenameTemplate: (templateId: string, name: string) => void;
  onDeleteTemplate: (templateId: string) => void;
}

export function TemplateSidebar({
  templates,
  activeTemplateId,
  onSelectTemplate,
  onUploadTemplate,
  onRenameTemplate,
  onDeleteTemplate,
}: TemplateSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadSize, setUploadSize] = useState<CertificatePageSize>('a4-landscape');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUploadTemplate(file, uploadSize);
    }
    event.target.value = '';
  };

  const handleStartRename = (template: CertificateTemplate, event: React.MouseEvent) => {
    event.stopPropagation();
    setEditingId(template.id);
    setNameDraft(template.name);
  };

  const handleCommitRename = (templateId: string) => {
    const trimmed = nameDraft.trim();
    if (trimmed) onRenameTemplate(templateId, trimmed);
    setEditingId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Saved Designs
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {templates.length} templates
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Upload Size
        </span>
        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
          {(['a4-landscape', 'a5-landscape'] as const).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setUploadSize(size)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                uploadSize === size
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {size === 'a4-landscape' ? 'A4' : 'A5'}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="w-full flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-4 text-center hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors cursor-pointer"
      >
        <Upload size={18} className="text-indigo-600 dark:text-indigo-400" />
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
          Upload Design (PNG / JPG)
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Save as {uploadSize === 'a5-landscape' ? 'A5 Landscape' : 'A4 Landscape'}
        </span>
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
        {templates.map((template) => {
          const isActive = template.id === activeTemplateId;
          const isEditing = editingId === template.id;

          return (
            <div
              key={template.id}
              onClick={() => onSelectTemplate(template)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTemplate(template);
                }
              }}
              className={`group rounded-xl border p-2.5 transition-colors cursor-pointer ${
                isActive
                  ? 'border-indigo-500 bg-indigo-50/60 dark:border-indigo-400 dark:bg-indigo-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="relative mb-2 aspect-[297/210] w-full overflow-hidden rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white">
                {template.backgroundUrl ? (
                  <img
                    src={template.backgroundUrl}
                    alt={template.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <FileImage size={20} />
                  </div>
                )}
              </div>

              {isEditing ? (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    autoFocus
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCommitRename(template.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-indigo-400 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-slate-900 dark:text-slate-100 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleCommitRename(template.id)}
                    aria-label="Save template name"
                    className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    aria-label="Cancel rename"
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {template.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {template.isBuiltIn ? 'Built-in' : 'Saved'} · {getPageSizeSpec(template.pageSize).shortLabel}
                    </p>
                  </div>
                  {!template.isBuiltIn && (
                    <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => handleStartRename(template, e)}
                        aria-label={`Rename ${template.name}`}
                        className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteTemplate(template.id);
                        }}
                        aria-label={`Delete ${template.name}`}
                        className="rounded-lg p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
