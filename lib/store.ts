'use client';

import { create } from 'zustand';
import type {
  LeadList, LeadRow, Settings, ImportDraft, ModalKind, EnrichDepth, EnrichRun, CellStatus,
} from './types';
import { seedLists } from './mockData';
import { autoDetectMapping } from './mapping';
import { parseFile } from './parse';
import { simulateEnrichRow, plannedFields } from './enrichSim';

interface Toast {
  id: string;
  kind: 'ok' | 'warn' | 'err';
  msg: string;
}

interface State {
  hydrated: boolean;
  lists: LeadList[];
  activeListId: string | null;
  selectedIds: string[];
  settings: Settings;
  importDraft: ImportDraft | null;
  modal: ModalKind;
  enrichRun: EnrichRun | null;
  toasts: Toast[];

  // lifecycle
  bootstrap: () => void;
  resetDemo: () => void;

  // lists
  setActiveList: (id: string) => void;
  deleteList: (id: string) => void;
  renameList: (id: string, name: string) => void;
  getActiveList: () => LeadList | null;

  // selection
  setSelectedIds: (ids: string[]) => void;

  // cells
  updateCell: (rowId: string, key: string, value: string) => void;

  // modal
  openModal: (m: ModalKind) => void;
  closeModal: () => void;

  // import
  startImportFromFile: (file: File) => Promise<void>;
  setMapping: (colIndex: number, fieldKey: string | null) => void;
  setImportStep: (step: 1 | 2 | 3) => void;
  cancelImport: () => void;
  commitImport: (listName: string) => void;

  // settings
  setSettings: (patch: Partial<Settings>) => void;

  // enrichment
  enrichRows: (rowIds: string[], depth: EnrichDepth) => Promise<void>;

  // toasts
  pushToast: (kind: Toast['kind'], msg: string) => void;
  dismissToast: (id: string) => void;
}

const uid = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const DEFAULT_SETTINGS: Settings = {
  hunterKey: '',
  prospeoKey: '',
  hunterCredits: null,
  prospeoCredits: null,
};

const CONCURRENCY = 4;

export const useStore = create<State>((set, get) => ({
  hydrated: false,
  lists: [],
  activeListId: null,
  selectedIds: [],
  settings: DEFAULT_SETTINGS,
  importDraft: null,
  modal: null,
  enrichRun: null,
  toasts: [],

  bootstrap: () => {
    if (get().hydrated) return;
    const lists = seedLists();
    set({ lists, activeListId: lists[0]?.id ?? null, hydrated: true });
  },

  resetDemo: () => {
    const lists = seedLists();
    set({
      lists,
      activeListId: lists[0]?.id ?? null,
      selectedIds: [],
      enrichRun: null,
      modal: null,
      importDraft: null,
      hydrated: true,
    });
    get().pushToast('ok', 'Demo reset — lists restored to their starting state.');
  },

  setActiveList: (id) => set({ activeListId: id, selectedIds: [] }),

  deleteList: (id) =>
    set((s) => {
      const lists = s.lists.filter((l) => l.id !== id);
      const activeListId = s.activeListId === id ? (lists[0]?.id ?? null) : s.activeListId;
      return { lists, activeListId, selectedIds: [] };
    }),

  renameList: (id, name) =>
    set((s) => ({ lists: s.lists.map((l) => (l.id === id ? { ...l, name } : l)) })),

  getActiveList: () => {
    const s = get();
    return s.lists.find((l) => l.id === s.activeListId) ?? null;
  },

  setSelectedIds: (ids) => set({ selectedIds: ids }),

  updateCell: (rowId, key, value) =>
    set((s) => ({
      lists: s.lists.map((l) =>
        l.id !== s.activeListId
          ? l
          : {
              ...l,
              rows: l.rows.map((r) => {
                if (r.id !== rowId) return r;
                const status = { ...r.status };
                delete status[key]; // manual edit clears notfound/justfilled
                return { ...r, values: { ...r.values, [key]: value }, status };
              }),
            },
      ),
    })),

  openModal: (m) => set({ modal: m }),
  closeModal: () => set({ modal: null }),

  startImportFromFile: async (file) => {
    const { headers, rows } = await parseFile(file);
    const { mapping, confidence } = autoDetectMapping(headers);
    set({
      importDraft: { fileName: file.name, rawHeaders: headers, rawRows: rows, mapping, confidence, step: 2 },
      modal: 'import',
    });
  },

  setMapping: (colIndex, fieldKey) =>
    set((s) => {
      if (!s.importDraft) return {};
      const mapping = { ...s.importDraft.mapping };
      // a field maps to at most one column — release it elsewhere
      if (fieldKey) {
        for (const k of Object.keys(mapping)) {
          if (mapping[+k] === fieldKey) mapping[+k] = null;
        }
      }
      mapping[colIndex] = fieldKey;
      const confidence = { ...s.importDraft.confidence, [colIndex]: fieldKey ? 1 : 0 };
      return { importDraft: { ...s.importDraft, mapping, confidence } };
    }),

  setImportStep: (step) =>
    set((s) => (s.importDraft ? { importDraft: { ...s.importDraft, step } } : {})),

  cancelImport: () => set({ importDraft: null, modal: null }),

  commitImport: (listName) => {
    const draft = get().importDraft;
    if (!draft) return;
    const cols = Object.entries(draft.mapping)
      .filter(([, f]) => f)
      .map(([i, f]) => ({ idx: +i, field: f as string }));

    const rows: LeadRow[] = draft.rawRows
      .map((raw) => {
        const values: Record<string, string> = {};
        for (const { idx, field } of cols) {
          const v = (raw[idx] ?? '').trim();
          if (v) values[field] = v;
        }
        return { id: uid('row'), values, status: {} };
      })
      .filter((r) => r.values.brand); // brand is required

    const list: LeadList = { id: uid('list'), name: listName, createdAt: Date.now(), rows };
    set((s) => ({
      lists: [list, ...s.lists],
      activeListId: list.id,
      importDraft: null,
      modal: null,
      selectedIds: [],
    }));
    get().pushToast('ok', `Imported ${rows.length} brands into "${listName}".`);
  },

  setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

  enrichRows: async (rowIds, depth) => {
    const listId = get().activeListId;
    if (!listId || rowIds.length === 0) return;
    const settings = get().settings;

    // ── set every targeted cell to "enriching" up front ──
    const setRowStatus = (rowId: string, patch: Record<string, CellStatus | undefined>) =>
      set((s) => ({
        lists: s.lists.map((l) =>
          l.id !== listId
            ? l
            : {
                ...l,
                rows: l.rows.map((r) => {
                  if (r.id !== rowId) return r;
                  const status = { ...r.status };
                  for (const [k, v] of Object.entries(patch)) {
                    if (v === undefined) delete status[k];
                    else status[k] = v;
                  }
                  return { ...r, status };
                }),
              },
        ),
      }));

    const applyResult = (rowId: string, values: Record<string, string>, notFound: string[]) =>
      set((s) => ({
        lists: s.lists.map((l) =>
          l.id !== listId
            ? l
            : {
                ...l,
                rows: l.rows.map((r) => {
                  if (r.id !== rowId) return r;
                  const status = { ...r.status };
                  const newValues = { ...r.values };
                  for (const [k, v] of Object.entries(values)) {
                    newValues[k] = v;
                    status[k] = 'justfilled';
                  }
                  for (const k of notFound) status[k] = 'notfound';
                  // clear any leftover "enriching" flags for this row
                  for (const k of Object.keys(status)) {
                    if (status[k] === 'enriching') delete status[k];
                  }
                  return { ...r, values: newValues, status };
                }),
              },
        ),
      }));

    const list = get().lists.find((l) => l.id === listId)!;
    const rowsToRun = list.rows.filter((r) => rowIds.includes(r.id));

    set({
      enrichRun: { active: true, depth, total: rowsToRun.length, done: 0, found: 0, notFound: 0 },
      modal: null,
    });

    // mark enriching
    for (const r of rowsToRun) {
      const planned = plannedFields(r, depth, settings);
      const patch: Record<string, CellStatus> = {};
      for (const k of planned) patch[k] = 'enriching';
      if (Object.keys(patch).length) setRowStatus(r.id, patch);
    }

    // concurrency-limited run
    let cursor = 0;
    const worker = async () => {
      while (cursor < rowsToRun.length) {
        const row = rowsToRun[cursor++];
        const fresh = get().lists.find((l) => l.id === listId)?.rows.find((x) => x.id === row.id);
        if (!fresh) continue;
        const res = await simulateEnrichRow(fresh, depth, settings);
        applyResult(row.id, res.values, res.notFound);

        // deduct credits + bump counters
        set((s) => {
          const run = s.enrichRun;
          const ns = { ...s.settings };
          if (ns.hunterCredits != null) ns.hunterCredits = Math.max(0, ns.hunterCredits - res.creditsUsed.hunter);
          if (ns.prospeoCredits != null) ns.prospeoCredits = Math.max(0, ns.prospeoCredits - res.creditsUsed.prospeo);
          return {
            settings: ns,
            enrichRun: run
              ? {
                  ...run,
                  done: run.done + 1,
                  found: run.found + Object.keys(res.values).length,
                  notFound: run.notFound + res.notFound.length,
                }
              : run,
          };
        });

        // clear the justfilled flash after the animation
        setTimeout(() => {
          set((s) => ({
            lists: s.lists.map((l) =>
              l.id !== listId
                ? l
                : {
                    ...l,
                    rows: l.rows.map((r) => {
                      if (r.id !== row.id) return r;
                      const status = { ...r.status };
                      for (const k of Object.keys(status)) {
                        if (status[k] === 'justfilled') delete status[k];
                      }
                      return { ...r, status };
                    }),
                  },
            ),
          }));
        }, 1200);
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, rowsToRun.length) }, worker));

    const run = get().enrichRun;
    set({ enrichRun: null });
    get().pushToast(
      'ok',
      `Enriched ${rowsToRun.length} ${rowsToRun.length === 1 ? 'brand' : 'brands'} · ${run?.found ?? 0} fields found${run && run.notFound ? ` · ${run.notFound} not found` : ''}.`,
    );
  },

  pushToast: (kind, msg) => {
    const id = uid('t');
    set((s) => ({ toasts: [...s.toasts, { id, kind, msg }] }));
    setTimeout(() => get().dismissToast(id), 4200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
