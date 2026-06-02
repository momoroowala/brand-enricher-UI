'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Upload } from 'lucide-react';
import { useStore } from '@/lib/store';
import Sidebar from './Sidebar';
import Toolbar from './Toolbar';
import Toasts from './Toasts';
import EnrichModal from './enrich/EnrichModal';
import ImportStepper from './import/ImportStepper';
import SettingsPanel from './settings/SettingsPanel';

// AG Grid touches `window` — load it client-only.
const EnrichmentGrid = dynamic(() => import('./grid/EnrichmentGrid'), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-muted">Loading grid…</div>,
});

export default function AppShell() {
  const bootstrap = useStore((s) => s.bootstrap);
  const hasLists = useStore((s) => s.lists.length > 0);
  const activeListId = useStore((s) => s.activeListId);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return (
    <div className="relative z-10 flex h-screen w-screen overflow-hidden">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        {hasLists && activeListId ? (
          <>
            <Toolbar />
            <div className="min-h-0 flex-1 p-4">
              <div className="h-full animate-fade-up overflow-hidden rounded-lg border border-rule shadow-soft">
                <EnrichmentGrid />
              </div>
            </div>
          </>
        ) : (
          <EmptyState />
        )}
      </main>

      {/* Overlays */}
      <ImportStepper />
      <EnrichModal />
      <SettingsPanel />
      <Toasts />
    </div>
  );
}

function EmptyState() {
  const startImportFromFile = useStore((s) => s.startImportFromFile);
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-olive-50 text-olive-700">
        <Upload size={24} />
      </div>
      <h2 className="font-display text-xl text-ink">Upload a lead list to begin</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">
        Drop in a CSV or Excel file. You’ll map its columns to brand, website, email, and more — then enrich the
        gaps in one click.
      </p>
      <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-md bg-olive-700 px-4 py-2.5 text-sm font-medium text-cream shadow-soft hover:bg-olive-800">
        <Upload size={15} />
        Choose file
        <input
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) startImportFromFile(f);
            e.target.value = '';
          }}
        />
      </label>
    </div>
  );
}
