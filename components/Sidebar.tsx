'use client';

import { useRef } from 'react';
import { Upload, Settings, Trash2, Layers, KeyRound } from 'lucide-react';
import { useStore } from '@/lib/store';
import { CORE_FIELDS } from '@/lib/fields';
import type { LeadList } from '@/lib/types';
import { StatusDot, IconButton } from './ui/primitives';

function completeness(list: LeadList): number {
  if (!list.rows.length) return 0;
  const per = list.rows.map((r) => CORE_FIELDS.filter((f) => r.values[f.key]).length / CORE_FIELDS.length);
  return Math.round((per.reduce((a, b) => a + b, 0) / per.length) * 100);
}

export default function Sidebar() {
  const lists = useStore((s) => s.lists);
  const activeListId = useStore((s) => s.activeListId);
  const setActiveList = useStore((s) => s.setActiveList);
  const deleteList = useStore((s) => s.deleteList);
  const startImportFromFile = useStore((s) => s.startImportFromFile);
  const openModal = useStore((s) => s.openModal);
  const settings = useStore((s) => s.settings);

  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-rule bg-cream/60">
      {/* Wordmark */}
      <div className="flex items-center gap-2.5 px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-olive-700 text-cream">
          <Layers size={16} />
        </div>
        <div className="leading-tight">
          <div className="font-display text-md font-semibold text-ink">Enrichment</div>
          <div className="label-caps !text-[9px]">ATP Lead Board</div>
        </div>
      </div>

      {/* Upload */}
      <div className="px-3 pb-2">
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) startImportFromFile(f);
            e.target.value = '';
          }}
        />
        <button
          onClick={() => fileRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-olive-300 bg-olive-50/60 py-2.5
            text-sm font-medium text-olive-700 transition-colors hover:border-olive-400 hover:bg-olive-50"
        >
          <Upload size={15} />
          Upload lead list
        </button>
      </div>

      {/* Lists */}
      <div className="px-4 pb-1 pt-2">
        <span className="label-caps">Lists</span>
      </div>
      <nav className="flex-1 overflow-y-auto px-2">
        {lists.length === 0 && (
          <p className="px-2 py-6 text-center text-xs text-muted">No lists yet. Upload a CSV or Excel file to begin.</p>
        )}
        {lists.map((l, i) => {
          const active = l.id === activeListId;
          const pct = completeness(l);
          return (
            <button
              key={l.id}
              onClick={() => setActiveList(l.id)}
              style={{ animationDelay: `${i * 45}ms` }}
              className={`group mb-0.5 flex w-full animate-fade-up flex-col gap-1.5 rounded-md px-2.5 py-2 text-left transition-[background-color,box-shadow,transform] duration-150 ease-out-quart
                ${active ? 'bg-paper shadow-rim' : 'hover:-translate-y-px hover:bg-paper/60'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate text-sm ${active ? 'font-semibold text-ink' : 'text-ink/85'}`}>
                  {l.name}
                </span>
                <span
                  role="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete list "${l.name}"?`)) deleteList(l.id);
                  }}
                  className="opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <Trash2 size={13} className="text-muted hover:text-err" />
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-200">
                  <div
                    className={`h-full rounded-full ${pct === 100 ? 'bg-ok' : 'bg-olive-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-2xs tabular-nums text-muted">{l.rows.length}</span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer: credits + settings */}
      <div className="border-t border-rule px-3 py-3">
        {(settings.hunterKey || settings.prospeoKey) && (
          <div className="mb-2 space-y-1 rounded-md bg-paper px-2.5 py-2 shadow-rim">
            {settings.hunterKey && (
              <div className="flex items-center justify-between text-2xs">
                <span className="flex items-center gap-1.5 text-muted">
                  <StatusDot tone="ok" /> Hunter
                </span>
                <span className="tabular-nums text-ink">
                  {settings.hunterCredits != null ? `${settings.hunterCredits.toLocaleString()} cr` : 'live'}
                </span>
              </div>
            )}
            {settings.prospeoKey && (
              <div className="flex items-center justify-between text-2xs">
                <span className="flex items-center gap-1.5 text-muted">
                  <StatusDot tone="ok" /> Prospeo
                </span>
                <span className="tabular-nums text-ink">
                  {settings.prospeoCredits != null ? `${settings.prospeoCredits.toLocaleString()} cr` : 'live'}
                </span>
              </div>
            )}
          </div>
        )}
        <button
          onClick={() => openModal('settings')}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-muted transition-colors hover:bg-paper hover:text-ink"
        >
          {settings.hunterKey || settings.prospeoKey ? <KeyRound size={15} /> : <Settings size={15} />}
          API keys & settings
        </button>
      </div>
    </aside>
  );
}
