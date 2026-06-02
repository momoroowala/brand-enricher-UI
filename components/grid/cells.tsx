'use client';

import type { ICellRendererParams } from 'ag-grid-community';
import { Sparkles, ExternalLink, RotateCw } from 'lucide-react';
import type { LeadRow, CellStatus } from '@/lib/types';
import { CORE_FIELDS, FIELD_BY_KEY } from '@/lib/fields';
import { useStore } from '@/lib/store';

function statusOf(row: LeadRow, key: string): CellStatus | undefined {
  return row.status?.[key];
}

function prettyUrl(v: string): string {
  try {
    const u = new URL(v.startsWith('http') ? v : `https://${v}`);
    const path = u.pathname.length > 1 ? u.pathname : '';
    return (u.hostname.replace(/^www\./, '') + path).replace(/\/$/, '');
  } catch {
    return v;
  }
}

/** Generic value cell: handles filled / empty / enriching / not-found / flash. */
export function ValueCell(params: ICellRendererParams) {
  const row = params.data as LeadRow;
  const key = (params.colDef?.colId ?? params.column?.getColId() ?? '') as string;
  const field = FIELD_BY_KEY[key];
  const value = row.values[key];
  const status = statusOf(row, key);

  if (status === 'enriching') {
    return <EnrichParticles />;
  }

  if (!value && status === 'notfound') {
    return <BlankCell row={row} />;
  }

  if (!value) {
    return (
      <span className="select-none text-[#aab897]" aria-label="Missing">
        ┄┄┄
      </span>
    );
  }

  // Freshly-enriched cells get an in-place green highlight that fades — no
  // vertical movement, the value just appears where it belongs.
  const flash = status === 'justfilled' ? 'animate-flash-ok rounded' : '';

  if (field?.isUrl) {
    return (
      <a
        href={value.startsWith('http') ? value : `https://${value}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={`group flex w-full min-w-0 items-center gap-1 text-terra-600 hover:text-terra-700 ${flash}`}
        title={value}
      >
        <span className="truncate">{prettyUrl(value)}</span>
        <ExternalLink size={11} className="shrink-0 opacity-0 transition-opacity group-hover:opacity-60" />
      </a>
    );
  }

  return (
    <span className={`block w-full truncate text-ink ${flash}`} title={value}>
      {value}
    </span>
  );
}

// Came back empty: just a blank box. Hover reveals a quiet retry affordance.
function BlankCell({ row }: { row: LeadRow }) {
  const enrichRows = useStore((s) => s.enrichRows);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        enrichRows([row.id], 'full');
      }}
      title="No result found — click to retry"
      className="group inline-flex items-center gap-1.5"
    >
      <span className="inline-block h-4 w-16 rounded-sm border border-dashed border-[#c6d4b4]" />
      <RotateCw size={11} className="text-muted opacity-0 transition-opacity group-hover:opacity-70" />
    </button>
  );
}

// Loading state: a small, GPU-cheap particle rise. Pure CSS (transform/opacity)
// so it stays smooth even when dozens of cells animate at once.
function EnrichParticles() {
  return (
    <span className="enrich-particles" aria-label="Enriching">
      <i /><i /><i /><i />
    </span>
  );
}

/** Brand cell: name + a tiny completeness meter across core fields. */
export function BrandCell(params: ICellRendererParams) {
  const row = params.data as LeadRow;
  const fields = CORE_FIELDS;
  const filled = fields.filter((f) => row.values[f.key]).length;
  const pct = Math.round((filled / fields.length) * 100);
  return (
    <div className="flex w-full items-center gap-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium text-ink" title={row.values.brand}>
          {row.values.brand || <span className="text-surface-300">Unnamed</span>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5" title={`${filled}/${fields.length} core fields`}>
        <div className="h-1.5 w-10 overflow-hidden rounded-full bg-surface-200">
          <div
            className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? 'bg-ok' : 'bg-olive-400'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="w-7 text-right text-2xs tabular-nums text-muted">{pct}%</span>
      </div>
    </div>
  );
}

/** Right-pinned per-row quick enrich. */
export function ActionCell(params: ICellRendererParams) {
  const row = params.data as LeadRow;
  const setSelectedIds = useStore((s) => s.setSelectedIds);
  const openModal = useStore((s) => s.openModal);
  return (
    <div className="flex w-full justify-center">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setSelectedIds([row.id]);
          openModal('enrich');
        }}
        title="Enrich this brand"
        className="inline-flex h-7 items-center gap-1 rounded-sm border border-olive-200 bg-olive-50 px-2 text-2xs font-semibold text-olive-700 transition-colors hover:bg-olive-100"
      >
        <Sparkles size={12} />
        Enrich
      </button>
    </div>
  );
}
