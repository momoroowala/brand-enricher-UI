'use client';

import { useState, useMemo, useEffect } from 'react';
import { Sparkles, Globe, Mail, Crown, Check, Info } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Modal, ModalHeader, Button, Pill } from '../ui/primitives';
import { DEPTHS, FIELD_BY_KEY } from '@/lib/fields';
import type { EnrichDepth, LeadRow } from '@/lib/types';
import { plannedFields, estimateCredits } from '@/lib/enrichSim';
import { selectTopN } from '@/lib/gridApi';

const DEPTH_ICON: Record<EnrichDepth, React.ReactNode> = {
  website: <Globe size={16} />,
  contact: <Mail size={16} />,
  full: <Crown size={16} />,
};

const TOP_N = [10, 20, 30, 40, 50];

export default function EnrichModal() {
  const open = useStore((s) => s.modal === 'enrich');
  const closeModal = useStore((s) => s.closeModal);
  const selectedIds = useStore((s) => s.selectedIds);
  const list = useStore((s) => s.lists.find((l) => l.id === s.activeListId) ?? null);
  const settings = useStore((s) => s.settings);
  const enrichRows = useStore((s) => s.enrichRows);

  const [depth, setDepth] = useState<EnrichDepth>('contact');

  const rows: LeadRow[] = useMemo(
    () => (list ? list.rows.filter((r) => selectedIds.includes(r.id)) : []),
    [list, selectedIds],
  );

  // Per-field "how many of the selected rows are missing this" for the chosen depth.
  const fieldImpact = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of rows) for (const k of plannedFields(r, depth, settings)) counts[k] = (counts[k] ?? 0) + 1;
    return counts;
  }, [rows, depth, settings]);

  const totalToFill = Object.values(fieldImpact).reduce((a, b) => a + b, 0);
  const credits = useMemo(() => estimateCredits(rows, depth, settings), [rows, depth, settings]);

  const fullNeedsKeys = depth === 'full' && (!settings.hunterKey || !settings.prospeoKey);

  // Reset depth each time the modal opens fresh.
  useEffect(() => {
    if (open) setDepth('contact');
  }, [open]);

  return (
    <Modal open={open} onClose={closeModal} size="lg" labelledBy="enrich-title">
      <ModalHeader
        id="enrich-title"
        title="Enrich brands"
        subtitle="Pick how deep to go. Only missing fields are filled — fully-complete brands are skipped."
        onClose={closeModal}
      />

      <div className="overflow-y-auto px-6 py-5">
        {/* Scope */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Pill tone="olive" className="!text-xs !px-2.5 !py-1">
            <Check size={12} /> {rows.length} {rows.length === 1 ? 'brand' : 'brands'} selected
          </Pill>
          <span className="text-xs text-muted">or quickly select the first</span>
          {TOP_N.map((n) => (
            <button
              key={n}
              onClick={() => selectTopN(n)}
              disabled={(list?.rows.length ?? 0) < 1}
              className="rounded-full border border-rule bg-surface-50 px-2.5 py-1 text-2xs font-semibold text-ink hover:border-olive-300 hover:bg-olive-50"
            >
              {n}
            </button>
          ))}
        </div>

        {/* Depth cards */}
        <div className="grid grid-cols-3 gap-3">
          {DEPTHS.map((d) => {
            const sel = depth === d.key;
            return (
              <button
                key={d.key}
                onClick={() => setDepth(d.key)}
                className={`flex flex-col gap-2 rounded-md border p-3.5 text-left transition-all
                  ${sel ? 'border-olive-500 bg-olive-50/60 shadow-soft' : 'border-rule bg-surface-50 hover:border-olive-300'}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-md ${sel ? 'bg-olive-700 text-cream' : 'bg-surface-200 text-muted'}`}>
                    {DEPTH_ICON[d.key]}
                  </span>
                  {sel && <Check size={16} className="text-olive-700" />}
                </div>
                <div className="text-sm font-semibold text-ink">{d.label}</div>
                <div className="text-2xs leading-relaxed text-muted">{d.blurb}</div>
              </button>
            );
          })}
        </div>

        {/* What will fill */}
        <div className="mt-5 rounded-md border border-rule bg-surface-50 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="label-caps">This run will attempt</span>
            <span className="text-xs tabular-nums text-muted">{totalToFill} fields across {rows.length} brands</span>
          </div>
          {totalToFill === 0 ? (
            <p className="py-2 text-xs text-muted">
              Nothing to fill — the selected brands already have everything this depth covers.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(fieldImpact).map(([k, n]) => (
                <Pill key={k} tone="neutral" className="!px-2 !py-1">
                  {FIELD_BY_KEY[k]?.label ?? k}
                  <span className="ml-1 rounded-full bg-olive-100 px-1.5 text-[10px] font-bold text-olive-700">{n}</span>
                </Pill>
              ))}
            </div>
          )}

          {/* Credit cost (only when gated fields are in play) */}
          {(credits.hunter > 0 || credits.prospeo > 0) && (
            <div className="mt-3 flex items-center gap-3 border-t border-rule pt-3 text-xs">
              <span className="label-caps">Credit cost</span>
              {credits.hunter > 0 && (
                <Pill tone="terra">
                  Hunter −{credits.hunter}
                  {settings.hunterCredits != null && (
                    <span className="text-muted"> · {settings.hunterCredits.toLocaleString()} left</span>
                  )}
                </Pill>
              )}
              {credits.prospeo > 0 && (
                <Pill tone="terra">
                  Prospeo −{credits.prospeo}
                  {settings.prospeoCredits != null && (
                    <span className="text-muted"> · {settings.prospeoCredits.toLocaleString()} left</span>
                  )}
                </Pill>
              )}
            </div>
          )}

          {fullNeedsKeys && (
            <div className="mt-3 flex items-start gap-2 rounded-sm bg-[#F7EFD9] p-2.5 text-2xs text-[#8a6d2a]">
              <Info size={13} className="mt-0.5 shrink-0" />
              <span>
                Decision-maker fields need{' '}
                {!settings.hunterKey && <strong>Hunter</strong>}
                {!settings.hunterKey && !settings.prospeoKey && ' and '}
                {!settings.prospeoKey && <strong>Prospeo</strong>} connected. They’ll be skipped this run — everything
                else still fills.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2 border-t border-rule bg-paper px-6 py-4">
        <Button variant="ghost" onClick={closeModal}>
          Cancel
        </Button>
        <Button
          variant="terra"
          onClick={() => enrichRows(selectedIds, depth)}
          disabled={rows.length === 0 || totalToFill === 0}
        >
          <Sparkles size={15} />
          Enrich {rows.length} {rows.length === 1 ? 'brand' : 'brands'}
        </Button>
      </div>
    </Modal>
  );
}
