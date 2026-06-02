// ─── Core domain types for the Brand Enrichment lead board ───────────────

/** Which external service / pipeline a field is sourced from. Drives gating + cost. */
export type Gate = 'hunter' | 'prospeo';

export type FieldGroup = 'identity' | 'web' | 'contact' | 'decisionMaker';

export interface EnrichmentField {
  key: string;
  /** Column header label */
  label: string;
  /** Short label used on draggable mapping chips */
  short: string;
  group: FieldGroup;
  /** If set, the column is locked until that API key is connected. */
  gated?: Gate;
  editable: boolean;
  width: number;
  /** Human note: where this value comes from (tooltips + handoff doc). */
  sourceHint: string;
  /** Rendered as a link cell when true. */
  isUrl?: boolean;
}

/** Transient per-cell status. Absence of a status means: derive from value presence. */
export type CellStatus = 'enriching' | 'notfound' | 'justfilled';

export interface LeadRow {
  id: string;
  /** field key -> value */
  values: Record<string, string>;
  /** field key -> transient status (enriching / notfound / justfilled) */
  status: Record<string, CellStatus>;
}

export interface LeadList {
  id: string;
  name: string;
  createdAt: number;
  rows: LeadRow[];
}

/** The three enrichment depths the modal offers. */
export type EnrichDepth = 'website' | 'contact' | 'full';

export interface EnrichDepthDef {
  key: EnrichDepth;
  label: string;
  blurb: string;
  /** Field keys this depth attempts to fill (only if currently empty). */
  fills: string[];
  /** True if it must resolve a website first when one is missing. */
  needsWebsite: boolean;
}

export interface Settings {
  hunterKey: string;
  prospeoKey: string;
  /** Remaining credits, shown only when the matching key is connected. */
  hunterCredits: number | null;
  prospeoCredits: number | null;
}

/** Draft state while the import stepper is open. */
export interface ImportDraft {
  fileName: string;
  rawHeaders: string[];
  rawRows: string[][];
  /** raw column index -> field key (or null = ignored) */
  mapping: Record<number, string | null>;
  /** raw column index -> mapping confidence 0..1 (from auto-detect) */
  confidence: Record<number, number>;
  step: 1 | 2 | 3;
}

export type ModalKind = 'import' | 'enrich' | 'settings' | null;

export interface EnrichRun {
  active: boolean;
  depth: EnrichDepth;
  total: number;
  done: number;
  found: number;
  notFound: number;
}
