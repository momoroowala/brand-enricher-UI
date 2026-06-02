'use client';

import type { GridApi } from 'ag-grid-community';

// Module-level handle so the toolbar can drive selection on the grid
// (select-all, select top-N, quick filter) without prop drilling.
export const gridApiRef: { api: GridApi | null } = { api: null };

export function selectTopN(n: number) {
  const api = gridApiRef.api;
  if (!api) return;
  api.deselectAll();
  let i = 0;
  api.forEachNodeAfterFilterAndSort((node) => {
    if (i < n) node.setSelected(true);
    i++;
  });
}

export function selectAllRows() {
  gridApiRef.api?.selectAllFiltered();
}
export function clearSelection() {
  gridApiRef.api?.deselectAll();
}
export function setQuickFilter(text: string) {
  gridApiRef.api?.setGridOption('quickFilterText', text);
}
export function countFiltered(): number {
  return gridApiRef.api?.getDisplayedRowCount() ?? 0;
}
