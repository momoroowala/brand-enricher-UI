'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, Sparkles, ChevronDown, CheckCheck, X, Loader2, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/lib/store';
import { Button, Pill } from './ui/primitives';
import { selectTopN, selectAllRows, clearSelection, setQuickFilter } from '@/lib/gridApi';

const TOP_N = [10, 20, 30, 40, 50];

export default function Toolbar() {
  const list = useStore((s) => s.lists.find((l) => l.id === s.activeListId) ?? null);
  const selectedCount = useStore((s) => s.selectedIds.length);
  const openModal = useStore((s) => s.openModal);
  const enrichRun = useStore((s) => s.enrichRun);
  const resetDemo = useStore((s) => s.resetDemo);

  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const total = list?.rows.length ?? 0;

  return (
    <div className="relative z-30 flex items-center gap-3 border-b border-rule bg-paper/80 px-5 py-3 backdrop-blur">
      {/* Title */}
      <div className="min-w-0">
        <h1 className="truncate text-md font-semibold text-ink">{list?.name ?? 'No list'}</h1>
        <p className="text-2xs text-muted">
          {total.toLocaleString()} brands
          {selectedCount > 0 && <> · {selectedCount.toLocaleString()} selected</>}
        </p>
      </div>

      <div className="flex-1" />

      {/* Search */}
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setQuickFilter(e.target.value);
          }}
          placeholder="Search brands…"
          className="h-9 w-56 rounded-md border border-rule bg-surface-50 pl-8 pr-3 text-sm text-ink placeholder:text-muted/70
            focus:border-olive-400 focus:outline-none focus:ring-2 focus:ring-olive-500/20"
        />
      </div>

      {/* Select menu */}
      <div className="relative" ref={menuRef}>
        <Button variant="surface" onClick={() => setMenuOpen((o) => !o)}>
          <CheckCheck size={14} />
          Select
          <ChevronDown size={13} className={`transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
        </Button>
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="absolute right-0 top-11 z-50 w-48 overflow-hidden rounded-md border border-rule bg-paper p-1 shadow-lift"
            >
              <p className="px-2.5 py-1.5 text-2xs font-semibold uppercase tracking-wide text-muted">
                Select first…
              </p>
              {TOP_N.map((n) => (
                <button
                  key={n}
                  onClick={() => {
                    selectTopN(n);
                    setMenuOpen(false);
                  }}
                  disabled={n > total}
                  className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-sm text-ink hover:bg-surface-100 disabled:opacity-35"
                >
                  <span>Top {n}</span>
                  <span className="text-2xs tabular-nums text-muted">{Math.min(n, total)}</span>
                </button>
              ))}
              <div className="my-1 h-px bg-rule" />
              <button
                onClick={() => {
                  selectAllRows();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-sm text-ink hover:bg-surface-100"
              >
                <CheckCheck size={13} /> Select all
              </button>
              <button
                onClick={() => {
                  clearSelection();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-1.5 text-sm text-muted hover:bg-surface-100"
              >
                <X size={13} /> Clear selection
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Reset demo / animation */}
      <Button
        variant="ghost"
        onClick={resetDemo}
        disabled={!!enrichRun}
        title="Reset the demo to its starting state and replay the enrichment animation"
      >
        <RotateCcw size={14} />
        Reset
      </Button>

      {/* Enrich */}
      <Button
        variant="terra"
        onClick={() => openModal('enrich')}
        disabled={selectedCount === 0 || !!enrichRun}
      >
        <Sparkles size={15} />
        Enrich{selectedCount > 0 ? ` (${selectedCount})` : ''}
      </Button>

      {/* Run progress overlay */}
      <AnimatePresence>
        {enrichRun && (
          <motion.div
            initial={{ opacity: 0, y: -2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-5"
          >
            <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-surface-200">
              <motion.div
                className="h-full bg-terra-500"
                animate={{ width: `${(enrichRun.done / Math.max(1, enrichRun.total)) * 100}%` }}
                transition={{ ease: 'easeOut', duration: 0.3 }}
              />
            </div>
            <Pill tone="terra">
              <Loader2 size={11} className="animate-spin" />
              Enriching {enrichRun.done}/{enrichRun.total}
            </Pill>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
