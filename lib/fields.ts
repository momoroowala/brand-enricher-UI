import type { EnrichmentField, EnrichDepthDef, Gate } from './types';

/**
 * The field registry. Add a field here and it flows through the grid,
 * the column-mapping ribbon, and the enrichment modal automatically.
 */
export const FIELDS: EnrichmentField[] = [
  {
    key: 'brand',
    label: 'Brand',
    short: 'Brand',
    group: 'identity',
    editable: true,
    width: 190,
    sourceHint: 'Required input. The only field every row must have.',
  },
  {
    key: 'amazonUrl',
    label: 'Amazon Link',
    short: 'Amazon',
    group: 'identity',
    editable: true,
    width: 230,
    isUrl: true,
    sourceHint: 'Amazon product/storefront URL. The ASIN is parsed from it by the backend.',
  },
  {
    key: 'website',
    label: 'Website',
    short: 'Website',
    group: 'web',
    editable: true,
    width: 220,
    isUrl: true,
    sourceHint: 'Resolved by website_discoverer.py from brand / ASIN / email domain.',
  },
  {
    key: 'email',
    label: 'Email',
    short: 'Email',
    group: 'contact',
    editable: true,
    width: 220,
    sourceHint: 'Scraped from the website by contact_enricher.py.',
  },
  {
    key: 'phone',
    label: 'Phone',
    short: 'Phone',
    group: 'contact',
    editable: true,
    width: 150,
    sourceHint: 'Scraped from the website by contact_enricher.py.',
  },
  {
    key: 'contactForm',
    label: 'Contact Form',
    short: 'Form',
    group: 'contact',
    editable: true,
    width: 200,
    isUrl: true,
    sourceHint: 'Located by contact_form_finder.py.',
  },
  // ── Decision-maker fields: gated behind API keys, hidden until connected ──
  {
    key: 'dmName',
    label: 'Decision Maker',
    short: 'DM Name',
    group: 'decisionMaker',
    gated: 'hunter',
    editable: true,
    width: 170,
    sourceHint: 'Owner / founder. Requires a connected Hunter key.',
  },
  {
    key: 'dmEmail',
    label: 'DM Email',
    short: 'DM Email',
    group: 'decisionMaker',
    gated: 'hunter',
    editable: true,
    width: 220,
    sourceHint: 'Decision-maker email via Hunter. Costs 1 Hunter credit / brand.',
  },
  {
    key: 'dmPhone',
    label: 'DM Direct Phone',
    short: 'DM Phone',
    group: 'decisionMaker',
    gated: 'prospeo',
    editable: true,
    width: 170,
    sourceHint: 'Direct dial via Prospeo. Costs 1 Prospeo credit / brand.',
  },
];

export const FIELD_BY_KEY: Record<string, EnrichmentField> = Object.fromEntries(
  FIELDS.map((f) => [f.key, f]),
);

/** Core, always-visible fields (decision-maker fields appear only when keyed). */
export const CORE_FIELDS = FIELDS.filter((f) => !f.gated);
export const GATED_FIELDS = FIELDS.filter((f) => f.gated);

export function gateLabel(gate: Gate): string {
  return gate === 'hunter' ? 'Hunter' : 'Prospeo';
}

export const DEPTHS: EnrichDepthDef[] = [
  {
    key: 'website',
    label: 'Find website',
    blurb: 'Resolve the website / domain from brand name, Amazon link, or email. Nothing else.',
    fills: ['website'],
    needsWebsite: false,
  },
  {
    key: 'contact',
    label: 'Contact pack',
    blurb: 'Email, phone, and contact form scraped from the website. Finds the website first if missing.',
    fills: ['website', 'email', 'phone', 'contactForm'],
    needsWebsite: true,
  },
  {
    key: 'full',
    label: 'Full enrichment',
    blurb: 'Everything missing: website, full contact pack, plus decision-maker data where keys are connected.',
    fills: ['website', 'email', 'phone', 'contactForm', 'dmName', 'dmEmail', 'dmPhone'],
    needsWebsite: true,
  },
];

export const DEPTH_BY_KEY: Record<string, EnrichDepthDef> = Object.fromEntries(
  DEPTHS.map((d) => [d.key, d]),
);
