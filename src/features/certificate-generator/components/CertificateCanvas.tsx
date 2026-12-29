import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getPageSizeSpec } from '../constants';
import { CertificateField, CertificatePageSize } from '../types';

interface CertificateCanvasProps {
  backgroundUrl: string;
  pageSize?: CertificatePageSize;
  fields: CertificateField[];
  selectedFieldId: string | null;
  zoom: number;
  onSelectField: (fieldId: string | null) => void;
  onMoveField: (fieldId: string, x: number, y: number) => void;
  onZoomChange: (zoom: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const SNAP_THRESHOLD_PERCENT = 1.2;

export function CertificateCanvas({
  backgroundUrl,
  pageSize = 'a4-landscape',
  fields,
  selectedFieldId,
  zoom,
  onSelectField,
  onMoveField,
  containerRef,
}: CertificateCanvasProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);
  const [bgLoadError, setBgLoadError] = useState(false);

  useEffect(() => {
    setBgLoadError(false);
  }, [backgroundUrl]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>, field: CertificateField) => {
      event.stopPropagation();
      onSelectField(field.id);

      const sheetEl = sheetRef.current;
      if (!sheetEl) return;

      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);

      const rect = sheetEl.getBoundingClientRect();
      const startClientX = event.clientX;
      const startClientY = event.clientY;
      const startX = field.x;
      const startY = field.y;

      const handleMove = (moveEvent: PointerEvent) => {
        const dxPct = ((moveEvent.clientX - startClientX) / rect.width) * 100;
        const dyPct = ((moveEvent.clientY - startClientY) / rect.height) * 100;

        let nextX = Math.max(0, Math.min(100, startX + dxPct));
        let nextY = Math.max(0, Math.min(100, startY + dyPct));

        // Snap to horizontal / vertical center for quick balanced alignment
        if (Math.abs(nextX - 50) <= SNAP_THRESHOLD_PERCENT) {
          nextX = 50;
          setSnapGuideX(50);
        } else {
          setSnapGuideX(null);
        }

        if (Math.abs(nextY - 50) <= SNAP_THRESHOLD_PERCENT) {
          nextY = 50;
          setSnapGuideY(50);
        } else {
          setSnapGuideY(null);
        }

        onMoveField(
          field.id,
          Math.round(nextX * 10) / 10,
          Math.round(nextY * 10) / 10
        );
      };

      const handleUp = () => {
        try {
          target.releasePointerCapture(event.pointerId);
        } catch {
          // Pointer may already be released
        }
        setSnapGuideX(null);
        setSnapGuideY(null);
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [onMoveField, onSelectField]
  );

  const spec = getPageSizeSpec(pageSize);
  const scaledW = spec.previewPx.width * zoom;
  const scaledH = spec.previewPx.height * zoom;

  return (
    <div
      ref={containerRef}
      onClick={() => onSelectField(null)}
      className="relative flex flex-1 min-h-[420px] overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-950/70 p-6"
    >
      <div
        className="relative m-auto shrink-0"
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
      >
        <div
          ref={sheetRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelectField(null);
          }}
          className="relative overflow-hidden bg-white shadow-xl select-none"
          style={{
            width: `${spec.previewPx.width}px`,
            height: `${spec.previewPx.height}px`,
            transform: `scale(${zoom})`,
            transformOrigin: '0 0',
          }}
        >
          {bgLoadError ? (
            <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-500 text-sm">
              Unable to load background artwork. Please upload a PNG, JPG, or WebP file.
            </div>
          ) : (
            <img
              src={backgroundUrl}
              alt={`${spec.shortLabel} background`}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setBgLoadError(true)}
              className="pointer-events-none block h-full w-full object-contain"
            />
          )}

          {/* Snap guides while dragging */}
          {snapGuideX !== null && (
            <div
              className="pointer-events-none absolute inset-y-0 z-20 border-l border-dashed border-indigo-500/80"
              style={{ left: `${snapGuideX}%` }}
            />
          )}
          {snapGuideY !== null && (
            <div
              className="pointer-events-none absolute inset-x-0 z-20 border-t border-dashed border-indigo-500/80"
              style={{ top: `${snapGuideY}%` }}
            />
          )}

          {fields
            .filter((field) => field.visible)
            .map((field) => {
              const isSelected = field.id === selectedFieldId;
              const translateX =
                field.align === 'center'
                  ? '-50%'
                  : field.align === 'right'
                    ? '-100%'
                    : '0%';

              return (
                <div
                  key={field.id}
                  onPointerDown={(e) => handlePointerDown(e, field)}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute cursor-move touch-none whitespace-pre-wrap break-words rounded-sm transition-[outline-color] duration-150 ${
                    isSelected
                      ? 'z-10 outline-2 outline-dashed outline-indigo-600 outline-offset-4 bg-indigo-500/5'
                      : 'outline-1 outline-transparent hover:outline-dashed hover:outline-indigo-400/70 hover:outline-offset-4'
                  }`}
                  style={{
                    left: `${field.x}%`,
                    top: `${field.y}%`,
                    width: `${field.maxWidth}%`,
                    transform: `translate(${translateX}, -50%)`,
                    fontFamily: field.fontFamily,
                    fontSize: `${field.fontSize}pt`,
                    fontWeight: field.fontWeight,
                    fontStyle: field.fontStyle,
                    color: field.color,
                    textAlign: field.align,
                    letterSpacing: `${field.letterSpacing}pt`,
                    lineHeight: 1.3,
                  }}
                >
                  {field.text || (
                    <span className="opacity-40 italic">{field.label}</span>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
