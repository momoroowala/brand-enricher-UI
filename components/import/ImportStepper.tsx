'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  DndContext, DragOverlay, useDraggable, useDroppable,
  PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { Check, GripVertical, ArrowRight, AlertTriangle, FileSpreadsheet, X } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Modal, Button, Pill } from '../ui/primitives';
import { FIELDS, FIELD_BY_KEY } from '@/lib/fields';

const PREVIEW_ROWS = 8;
const COL_W = 188;

// ─── A draggable field chip (lives in the tray or inside a column target) ───
function FieldChip({
  fieldKey,
  from,
  confirmed,
  unsure,
  onConfirm,
}: {
  fieldKey: string;
  from: number | 'tray';
  confirmed?: boolean;
  unsure?: boolean;
  onConfirm?: () => void;
}) {
  const f = FIELD_BY_KEY[fieldKey];
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `chip:${fieldKey}`,
    data: { fieldKey, from },
  });

  const tone = confirmed
    ? 'border-olive-500 bg-olive-100 text-olive-800'
    : unsure
      ? 'border-[#e7d4a3] bg-[#F7EFD9] text-[#8a6d2a]'
      : 'border-rule bg-paper text-ink';

  return (
    <div
      ref={setNodeRef}
      className={`flex items-center gap-1 rounded-full border px-2 py-1 text-2xs font-semibold shadow-rim transition-opacity
        ${tone} ${isDragging ? 'opacity-30' : ''}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none text-current/60 active:cursor-grabbing"
        aria-label={`Drag ${f?.label}`}
      >
        <GripVertical size={12} />
      </button>
      <span>{f?.short ?? fieldKey}</span>
      {f?.key === 'brand' && <span className="text-terra-500">*</span>}
      {unsure && onConfirm && (
        <button
          onClick={onConfirm}
          title="Confirm this mapping"
          className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#8a6d2a]/15 text-[#8a6d2a] hover:bg-[#8a6d2a]/25"
        >
          <Check size={10} />
        </button>
      )}
      {confirmed && <Check size={11} className="text-olive-700" />}
    </div>
  );
}

// ─── A column header acting as a drop target ───
function ColumnTarget({
  index,
  rawHeader,
  fieldKey,
  confidence,
  onConfirm,
  onClear,
}: {
  index: number;
  rawHeader: string;
  fieldKey: string | null;
  confidence: number;
  onConfirm: () => void;
  onClear: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${index}`, data: { index } });
  const confirmed = !!fieldKey && confidence >= 0.95;
  const unsure = !!fieldKey && confidence < 0.95;

  return (
    <div
      ref={setNodeRef}
      style={{ width: COL_W, minWidth: COL_W }}
      className={`flex flex-col gap-1.5 border-r border-rule px-2.5 py-2 transition-colors
        ${isOver ? 'bg-olive-100/70 ring-2 ring-inset ring-olive-400' : confirmed ? 'bg-olive-50/50' : 'bg-surface-50'}`}
    >
      <div className="flex h-7 items-center">
        {fieldKey ? (
          <div className="flex items-center gap-1">
            <FieldChip
              fieldKey={fieldKey}
              from={index}
              confirmed={confirmed}
              unsure={unsure}
              onConfirm={onConfirm}
            />
            <button onClick={onClear} className="text-muted hover:text-err" title="Unmap">
              <X size={12} />
            </button>
          </div>
        ) : (
          <span className={`text-2xs italic ${isOver ? 'text-olive-700' : 'text-muted/60'}`}>
            {isOver ? 'Drop to map' : 'unmapped'}
          </span>
        )}
      </div>
      <div className="truncate text-2xs font-medium text-muted" title={rawHeader}>
        {rawHeader}
      </div>
    </div>
  );
}

function StepDots({ step }: { step: 2 | 3 }) {
  const steps = ['Upload', 'Map columns', 'Preview & import'];
  const active = step; // 2 = map, 3 = preview; 1 already done
  return (
    <div className="flex items-center gap-2 text-2xs">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < active;
        const cur = n === active;
        return (
          <div key={label} className="flex items-center gap-2">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold
                ${done ? 'bg-olive-700 text-cream' : cur ? 'bg-olive-100 text-olive-800 ring-2 ring-olive-400' : 'bg-surface-200 text-muted'}`}
            >
              {done ? <Check size={11} /> : n}
            </span>
            <span className={cur ? 'font-semibold text-ink' : 'text-muted'}>{label}</span>
            {i < steps.length - 1 && <span className="mx-1 h-px w-5 bg-rule" />}
          </div>
        );
      })}
    </div>
  );
}

export default function ImportStepper() {
  const draft = useStore((s) => s.importDraft);
  const open = useStore((s) => s.modal === 'import' && !!draft);
  const setMapping = useStore((s) => s.setMapping);
  const setImportStep = useStore((s) => s.setImportStep);
  const cancelImport = useStore((s) => s.cancelImport);
  const commitImport = useStore((s) => s.commitImport);

  const [activeDrag, setActiveDrag] = useState<string | null>(null);
  const [listName, setListName] = useState('');

  useEffect(() => {
    if (draft) setListName(draft.fileName.replace(/\.(csv|xlsx|xls)$/i, ''));
  }, [draft?.fileName]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const mappedFields = useMemo(
    () => new Set(draft ? Object.values(draft.mapping).filter(Boolean) : []),
    [draft],
  );
  const trayFields = FIELDS.filter((f) => !mappedFields.has(f.key));
  const hasBrand = mappedFields.has('brand');

  const importableCount = useMemo(() => {
    if (!draft) return 0;
    const brandCol = Object.entries(draft.mapping).find(([, f]) => f === 'brand')?.[0];
    if (brandCol === undefined) return 0;
    return draft.rawRows.filter((r) => (r[+brandCol] ?? '').trim()).length;
  }, [draft]);

  const tray = useDroppableTray();

  if (!draft) return null;
  const step = draft.step === 3 ? 3 : 2;

  function onDragStart(e: DragStartEvent) {
    setActiveDrag(String(e.active.data.current?.fieldKey ?? ''));
  }
  function onDragEnd(e: DragEndEvent) {
    setActiveDrag(null);
    const fieldKey = e.active.data.current?.fieldKey as string | undefined;
    const over = e.over;
    if (!fieldKey || !over) return;
    if (over.id === 'tray') {
      const col = Object.entries(draft!.mapping).find(([, f]) => f === fieldKey)?.[0];
      if (col !== undefined) setMapping(+col, null);
    } else if (typeof over.id === 'string' && over.id.startsWith('col:')) {
      setMapping(over.data.current?.index as number, fieldKey);
    }
  }

  return (
    <Modal open={open} onClose={cancelImport} size="xl" labelledBy="import-title">
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-rule px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-olive-50 text-olive-700">
              <FileSpreadsheet size={18} />
            </span>
            <div>
              <h2 id="import-title" className="text-md font-semibold text-ink">
                Map “{draft.fileName}”
              </h2>
              <p className="text-2xs text-muted">
                {draft.rawRows.length.toLocaleString()} rows · {draft.rawHeaders.length} columns
              </p>
            </div>
          </div>
          <StepDots step={step} />
        </div>

        {step === 2 ? (
          <>
            {/* Tray */}
            <div ref={tray.setNodeRef} className="flex flex-wrap items-center gap-2 border-b border-rule bg-paper px-6 py-3">
              <span className="label-caps mr-1">Unmapped fields</span>
              {trayFields.length === 0 ? (
                <span className="text-2xs text-ok">All fields mapped ✓</span>
              ) : (
                trayFields.map((f) => <FieldChip key={f.key} fieldKey={f.key} from="tray" />)
              )}
              <span className="ml-auto text-2xs text-muted">Drag a chip onto a column · drag back here to unmap</span>
            </div>

            {/* Data + ribbon */}
            <div className="overflow-auto" style={{ maxHeight: '52vh' }}>
              <div className="inline-block min-w-full">
                {/* Mapping ribbon (sticky) */}
                <div className="sticky top-0 z-10 flex border-b border-rule bg-surface-50 shadow-sm">
                  {draft.rawHeaders.map((h, i) => (
                    <ColumnTarget
                      key={i}
                      index={i}
                      rawHeader={h}
                      fieldKey={draft.mapping[i] ?? null}
                      confidence={draft.confidence[i] ?? 0}
                      onConfirm={() => setMapping(i, draft.mapping[i] ?? null)}
                      onClear={() => setMapping(i, null)}
                    />
                  ))}
                </div>
                {/* Raw data preview (muted reference) */}
                {draft.rawRows.slice(0, PREVIEW_ROWS).map((row, r) => (
                  <div key={r} className="flex border-b border-rule/60">
                    {draft.rawHeaders.map((_, c) => (
                      <div
                        key={c}
                        style={{ width: COL_W, minWidth: COL_W }}
                        className={`truncate border-r border-rule/60 px-2.5 py-1.5 text-xs
                          ${draft.mapping[c] ? 'text-ink/80' : 'text-muted/50'}`}
                        title={row[c]}
                      >
                        {row[c] || '·'}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-rule bg-paper px-6 py-4">
              <div className="text-2xs">
                {hasBrand ? (
                  <span className="flex items-center gap-1.5 text-ok">
                    <Check size={13} /> Brand mapped · {importableCount.toLocaleString()} rows ready
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-warn">
                    <AlertTriangle size={13} /> Map a column to <strong>Brand</strong> to continue (required).
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={cancelImport}>
                  Cancel
                </Button>
                <Button variant="olive" onClick={() => setImportStep(3)} disabled={!hasBrand}>
                  Preview <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          // ─── Step 3: Preview ───
          <>
            <div className="overflow-auto px-6 py-5" style={{ maxHeight: '56vh' }}>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <Pill tone="olive">
                  <Check size={12} /> {importableCount.toLocaleString()} brands ready to import
                </Pill>
                {draft.rawRows.length - importableCount > 0 && (
                  <Pill tone="warn">
                    {(draft.rawRows.length - importableCount).toLocaleString()} skipped (no brand)
                  </Pill>
                )}
                {[...mappedFields].map((f) => (
                  <Pill key={f as string} tone="neutral">
                    {FIELD_BY_KEY[f as string]?.label}
                  </Pill>
                ))}
              </div>

              <div className="overflow-hidden rounded-md border border-rule">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-surface-100 text-left">
                      {[...mappedFields].map((f) => (
                        <th key={f as string} className="px-3 py-2 font-semibold uppercase tracking-wide text-muted">
                          {FIELD_BY_KEY[f as string]?.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {draft.rawRows.slice(0, 6).map((row, r) => (
                      <tr key={r} className="border-t border-rule/60">
                        {Object.entries(draft.mapping)
                          .filter(([, f]) => f)
                          .map(([i, f]) => (
                            <td key={f as string} className="px-3 py-1.5 text-ink/85">
                              {row[+i] || <span className="text-surface-300">—</span>}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-rule bg-paper px-6 py-4">
              <div className="flex items-center gap-2">
                <span className="text-2xs text-muted">Save as</span>
                <input
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                  className="h-8 w-56 rounded-sm border border-rule bg-surface-50 px-2.5 text-sm text-ink focus:border-olive-400 focus:outline-none focus:ring-2 focus:ring-olive-500/20"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setImportStep(2)}>
                  Back to mapping
                </Button>
                <Button
                  variant="terra"
                  onClick={() => commitImport(listName.trim() || draft.fileName)}
                  disabled={importableCount === 0}
                >
                  Import {importableCount.toLocaleString()} brands
                </Button>
              </div>
            </div>
          </>
        )}

        <DragOverlay>
          {activeDrag ? (
            <div className="flex items-center gap-1 rounded-full border border-olive-500 bg-olive-100 px-2 py-1 text-2xs font-semibold text-olive-800 shadow-lift">
              <GripVertical size={12} />
              {FIELD_BY_KEY[activeDrag]?.short ?? activeDrag}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </Modal>
  );
}

// small helper hook so the tray is a droppable without cluttering the component top
function useDroppableTray() {
  return useDroppable({ id: 'tray' });
}
