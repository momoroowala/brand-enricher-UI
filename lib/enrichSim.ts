// ─────────────────────────────────────────────────────────────────────────
//  ENRICHMENT SIMULATOR  (DEMO ONLY)
//
//  This fakes the real backend so every UI flow is fully clickable before any
//  API is wired. Replace `simulateEnrichRow` with a real call to your Python
//  pipeline (tools/brand_enrichment/) at the seam marked WIRE BACKEND HERE.
//  The shape of the return value is the contract your backend should honor.
// ─────────────────────────────────────────────────────────────────────────

import type { EnrichDepth, LeadRow, Settings } from './types';
import { DEPTH_BY_KEY, FIELD_BY_KEY } from './fields';
import {
  deriveWebsite, deriveEmail, derivePhone, deriveContactForm,
  deriveAsin, deriveAmazonUrl,
} from './mockData';

export interface EnrichResult {
  /** field key -> newly found value */
  values: Record<string, string>;
  /** field keys we attempted but could not find */
  notFound: string[];
  /** credits consumed this row, by gate */
  creditsUsed: { hunter: number; prospeo: number };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Which fields a depth will actually attempt for a given row + key state. */
export function plannedFields(row: LeadRow, depth: EnrichDepth, settings: Settings): string[] {
  const def = DEPTH_BY_KEY[depth];
  return def.fills.filter((key) => {
    if (row.values[key]) return false; // already present — skip
    const f = FIELD_BY_KEY[key];
    if (f.gated === 'hunter' && !settings.hunterKey) return false;
    if (f.gated === 'prospeo' && !settings.prospeoKey) return false;
    return true;
  });
}

/** Per-row credit estimate for the cost preview in the enrich modal. */
export function estimateCredits(rows: LeadRow[], depth: EnrichDepth, settings: Settings) {
  let hunter = 0;
  let prospeo = 0;
  for (const row of rows) {
    for (const key of plannedFields(row, depth, settings)) {
      const f = FIELD_BY_KEY[key];
      if (f.gated === 'hunter') hunter++;
      if (f.gated === 'prospeo') prospeo++;
    }
  }
  return { hunter, prospeo };
}

function fakeValue(brand: string, key: string): string {
  switch (key) {
    case 'website': return deriveWebsite(brand);
    case 'email': return deriveEmail(brand);
    case 'phone': return derivePhone();
    case 'contactForm': return deriveContactForm(brand);
    case 'asin': return deriveAsin();
    case 'amazonUrl': return deriveAmazonUrl(deriveAsin());
    case 'dmName': {
      const first = ['Jordan', 'Casey', 'Morgan', 'Riley', 'Avery', 'Taylor'][Math.floor(Math.random() * 6)];
      const last = ['Brooks', 'Hale', 'Nguyen', 'Okafor', 'Reyes', 'Sato'][Math.floor(Math.random() * 6)];
      return `${first} ${last}`;
    }
    case 'dmEmail': return deriveEmail(brand).replace(/^[^@]+/, 'founder');
    case 'dmPhone': return derivePhone();
    default: return '';
  }
}

/**
 * WIRE BACKEND HERE ────────────────────────────────────────────────
 * Simulates enriching one row at one depth. A real implementation would
 * POST { brand, asin, amazonUrl, website, email } + depth to the pipeline
 * and return the same { values, notFound, creditsUsed } shape.
 */
export async function simulateEnrichRow(
  row: LeadRow,
  depth: EnrichDepth,
  settings: Settings,
): Promise<EnrichResult> {
  const targets = plannedFields(row, depth, settings);
  const values: Record<string, string> = {};
  const notFound: string[] = [];
  const creditsUsed = { hunter: 0, prospeo: 0 };

  // Deliberate latency so the loading animation is clearly visible and the run
  // feels like it's really fetching (AI / n8n flow). ~1.4–2.8s per row; with
  // the worker pool this keeps a full list inside the ~5–10s window.
  await sleep(1400 + Math.random() * 1400);

  const brand = row.values.brand || 'brand';
  for (const key of targets) {
    const f = FIELD_BY_KEY[key];
    // Website resolves more often; deep/gated fields fail a bit more.
    const hitRate = key === 'website' ? 0.92 : f.gated ? 0.7 : 0.82;
    if (Math.random() < hitRate) {
      values[key] = fakeValue(brand, key);
      if (f.gated === 'hunter') creditsUsed.hunter++;
      if (f.gated === 'prospeo') creditsUsed.prospeo++;
    } else {
      notFound.push(key);
    }
  }
  return { values, notFound, creditsUsed };
}
