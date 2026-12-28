import React from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignLeft,
  AlignRight,
  Eye,
  EyeOff,
  Italic,
  Plus,
  Trash2,
} from 'lucide-react';
import { CERTIFICATE_FONTS } from '../constants';
import { CertificateField } from '../types';

interface FieldInspectorProps {
  fields: CertificateField[];
  selectedFieldId: string | null;
  onSelectField: (fieldId: string) => void;
  onUpdateField: (fieldId: string, updates: Partial<CertificateField>) => void;
  onAddField: () => void;
  onDeleteField: (fieldId: string) => void;
}

export function FieldInspector({
  fields,
  selectedFieldId,
  onSelectField,
  onUpdateField,
  onAddField,
  onDeleteField,
}: FieldInspectorProps) {
  const selectedField = fields.find((f) => f.id === selectedFieldId) || null;

  return (
    <div className="space-y-5">
      {/* Quick text entry list for daily use */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Certificate Fields
          </h2>
          <button
            type="button"
            onClick={onAddField}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus size={14} /> Add Field
          </button>
        </div>

        <div className="space-y-2.5">
          {fields.map((field) => {
            const isSelected = field.id === selectedFieldId;
            return (
              <div
                key={field.id}
                onClick={() => onSelectField(field.id)}
                className={`rounded-xl border p-2.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/40 dark:border-indigo-400 dark:bg-indigo-950/25'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                    {field.label}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateField(field.id, { visible: !field.visible });
                      }}
                      title={field.visible ? 'Hide field' : 'Show field'}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      {field.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteField(field.id);
                        }}
                        title="Remove field"
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  rows={field.text.includes('\n') ? 3 : 1}
                  value={field.text}
                  onFocus={() => onSelectField(field.id)}
                  onChange={(e) => onUpdateField(field.id, { text: e.target.value })}
                  placeholder={`Enter ${field.label.toLowerCase()}...`}
                  className="w-full resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected field typography & position controls */}
      {selectedField && (
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Style & Position
            </h3>
            <button
              type="button"
              onClick={() => onUpdateField(selectedField.id, { x: 50, align: 'center' })}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <AlignCenterHorizontal size={13} /> Center X
            </button>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Field Label (also used for Excel header)
            </label>
            <input
              value={selectedField.label}
              onChange={(e) => onUpdateField(selectedField.id, { label: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Font Family
            </label>
            <select
              value={selectedField.fontFamily}
              onChange={(e) => onUpdateField(selectedField.id, { fontFamily: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {CERTIFICATE_FONTS.map((font) => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Size (pt)
              </label>
              <input
                type="number"
                min={6}
                max={120}
                step={0.5}
                value={selectedField.fontSize}
                onChange={(e) =>
                  onUpdateField(selectedField.id, {
                    fontSize: Math.max(6, Math.min(120, Number(e.target.value) || 12)),
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Weight
              </label>
              <select
                value={selectedField.fontWeight}
                onChange={(e) =>
                  onUpdateField(selectedField.id, {
                    fontWeight: e.target.value as CertificateField['fontWeight'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="400">Regular</option>
                <option value="500">Medium</option>
                <option value="600">SemiBold</option>
                <option value="700">Bold</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Text Color
              </label>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1">
                <input
                  type="color"
                  value={selectedField.color}
                  onChange={(e) => onUpdateField(selectedField.id, { color: e.target.value })}
                  className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  {selectedField.color.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-0.5">
              {(['left', 'center', 'right'] as const).map((align) => {
                const Icon =
                  align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
                return (
                  <button
                    key={align}
                    type="button"
                    onClick={() => onUpdateField(selectedField.id, { align })}
                    title={`Align ${align}`}
                    className={`flex-1 rounded-md p-1.5 flex items-center justify-center transition-colors cursor-pointer ${
                      selectedField.align === align
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon size={14} />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  onUpdateField(selectedField.id, {
                    fontStyle: selectedField.fontStyle === 'italic' ? 'normal' : 'italic',
                  })
                }
                title="Toggle italic"
                className={`flex-1 rounded-md p-1.5 flex items-center justify-center transition-colors cursor-pointer ${
                  selectedField.fontStyle === 'italic'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Italic size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                X Position (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={selectedField.x}
                onChange={(e) =>
                  onUpdateField(selectedField.id, {
                    x: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Y Position (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={selectedField.y}
                onChange={(e) =>
                  onUpdateField(selectedField.id, {
                    y: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Max Width (%)
              </label>
              <input
                type="number"
                min={10}
                max={98}
                step={1}
                value={selectedField.maxWidth}
                onChange={(e) =>
                  onUpdateField(selectedField.id, {
                    maxWidth: Math.max(10, Math.min(98, Number(e.target.value) || 50)),
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Spacing (pt)
              </label>
              <input
                type="number"
                min={-2}
                max={12}
                step={0.2}
                value={selectedField.letterSpacing}
                onChange={(e) =>
                  onUpdateField(selectedField.id, {
                    letterSpacing: Math.max(-2, Math.min(12, Number(e.target.value) || 0)),
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs tabular-nums text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
