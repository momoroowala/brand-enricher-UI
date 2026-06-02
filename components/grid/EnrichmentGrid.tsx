'use client';

import { useMemo, useCallback, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef, GridReadyEvent, SelectionChangedEvent, ValueSetterParams } from 'ag-grid-community';
import { useStore } from '@/lib/store';
import { FIELDS } from '@/lib/fields';
import type { LeadRow } from '@/lib/types';
import { ValueCell, BrandCell, ActionCell } from './cells';
import { gridApiRef } from '@/lib/gridApi';

export default function EnrichmentGrid() {
  const list = useStore((s) => s.lists.find((l) => l.id === s.activeListId) ?? null);
  const settings = useStore((s) => s.settings);
  const updateCell = useStore((s) => s.updateCell);
  const setSelectedIds = useStore((s) => s.setSelectedIds);

  const columnDefs = useMemo<ColDef<LeadRow>[]>(() => {
    const visible = FIELDS.filter((f) => {
      if (f.gated === 'hunter') return !!settings.hunterKey;
      if (f.gated === 'prospeo') return !!settings.prospeoKey;
      return true;
    });

    const checkbox: ColDef<LeadRow> = {
      colId: '__select',
      width: 46,
      minWidth: 46,
      maxWidth: 46,
      pinned: 'left',
      checkboxSelection: true,
      headerCheckboxSelection: true,
      headerCheckboxSelectionFilteredOnly: true,
      sortable: false,
      resizable: false,
      suppressMovable: true,
      lockPosition: true,
      headerClass: 'select-header',
    };

    const dataCols: ColDef<LeadRow>[] = visible.map((f) => ({
      colId: f.key,
      headerName: f.label.toUpperCase(),
      headerTooltip: f.sourceHint,
      width: f.width,
      pinned: f.key === 'brand' ? 'left' : undefined,
      editable: f.editable,
      singleClickEdit: false,
      valueGetter: (p) => (p.data ? p.data.values[f.key] ?? '' : ''),
      valueSetter: (p: ValueSetterParams<LeadRow>) => {
        if (!p.data) return false;
        updateCell(p.data.id, f.key, String(p.newValue ?? '').trim());
        return true;
      },
      cellRenderer: f.key === 'brand' ? BrandCell : ValueCell,
      cellClass: 'leading-none',
    }));

    const actions: ColDef<LeadRow> = {
      colId: '__actions',
      headerName: '',
      width: 110,
      minWidth: 110,
      pinned: 'right',
      sortable: false,
      resizable: false,
      editable: false,
      suppressMovable: true,
      cellRenderer: ActionCell,
    };

    return [checkbox, ...dataCols, actions];
  }, [settings.hunterKey, settings.prospeoKey, updateCell]);

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      resizable: true,
      suppressHeaderMenuButton: true,
      suppressHeaderContextMenu: true,
    }),
    [],
  );

  const onGridReady = useCallback((e: GridReadyEvent) => {
    gridApiRef.api = e.api;
  }, []);

  // AG Grid only repaints a cell when its *value* changes. Our cells also react
  // to per-cell status (enriching / not-found / just-filled), which leaves the
  // value untouched — so force a refresh whenever any row data changes.
  useEffect(() => {
    gridApiRef.api?.refreshCells({ force: true });
  }, [list?.rows]);

  const onSelectionChanged = useCallback(
    (e: SelectionChangedEvent) => {
      setSelectedIds(e.api.getSelectedRows().map((r: LeadRow) => r.id));
    },
    [setSelectedIds],
  );

  if (!list) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <p className="text-sm text-muted">No list selected.</p>
      </div>
    );
  }

  return (
    <div className="ag-theme-quartz ag-theme-atp h-full w-full">
      <AgGridReact<LeadRow>
        rowData={list.rows}
        columnDefs={columnDefs}
        defaultColDef={defaultColDef}
        getRowId={(p) => p.data.id}
        rowSelection="multiple"
        suppressRowClickSelection
        onGridReady={onGridReady}
        onSelectionChanged={onSelectionChanged}
        animateRows={false}
        suppressColumnMoveAnimation
        stopEditingWhenCellsLoseFocus
        enableCellTextSelection
        rowHeight={40}
        headerHeight={40}
        tooltipShowDelay={300}
      />
    </div>
  );
}
