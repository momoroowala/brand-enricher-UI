import type { LeadList, LeadRow } from './types';

let _id = 0;
const uid = (p: string) => `${p}_${(++_id).toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function slug(brand: string): string {
  return brand.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 22);
}

export function deriveWebsite(brand: string): string {
  return `https://www.${slug(brand)}.com`;
}
export function deriveEmail(brand: string): string {
  const s = slug(brand);
  const box = ['info', 'hello', 'sales', 'contact', 'support'][Math.floor(Math.random() * 5)];
  return `${box}@${s}.com`;
}
export function derivePhone(): string {
  const a = 200 + Math.floor(Math.random() * 700);
  const b = 100 + Math.floor(Math.random() * 900);
  const c = 1000 + Math.floor(Math.random() * 9000);
  return `+1 (${a}) ${b}-${c}`;
}
export function deriveContactForm(brand: string): string {
  return `${deriveWebsite(brand)}/pages/contact`;
}
export function deriveAsin(): string {
  const chars = 'B0' + Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 34)]).join('');
  return chars;
}
export function deriveAmazonUrl(asin: string): string {
  return `https://www.amazon.com/dp/${asin}`;
}

const BRANDS_A = [
  'Sea Crane', 'Yololive', 'Nanolash', 'Nopalina', 'NutraChurn', 'Xtreme Mats',
  'Platinum Health', 'Formula 420', 'Tobacco Outlet', 'Santo Remedio',
  'California Olive Ranch', 'Goldenseal Botanics', 'Cedar & Sage', 'Briar Hill Foods',
  'Vireo Wellness', 'Auberge Naturals', 'Marlow Pet Co', 'Kestrel Outdoors',
  'Lumen Skincare', 'Harvest Lane', 'Copperline Tools', 'Maddox Supplements',
  'Vanta Hydration', 'Wren & Willow', 'Northwind Coffee', 'Pelican Bay Seafood',
];

const BRANDS_B = [
  'Atlas Packaging', 'BlueRidge Supply', 'Cobalt Distributors', 'Delta Foods Wholesale',
  'Evergreen Imports', 'Foundry Materials', 'Granite State Goods', 'Halcyon Trading',
  'Ironwood Logistics', 'Juniper Brands Co', 'Keystone Wholesale', 'Lakeshore Distributing',
  'Meridian Supply Group', 'Northstar Provisions', 'Orchard Hill Co', 'Pinnacle Goods',
  'Quartz Mountain Supply', 'Redwood Distributors', 'Summit Source', 'Tidewater Trading',
];

/**
 * Builds a row with realistic, intentionally-incomplete data so the board
 * demonstrates the "missing -> enrich" lifecycle on first load.
 */
function makeRow(brand: string, completeness: number): LeadRow {
  const values: Record<string, string> = { brand };
  const has = (p: number) => Math.random() < p * completeness;

  if (has(0.6)) values.amazonUrl = deriveAmazonUrl(deriveAsin());
  if (has(0.5)) values.website = deriveWebsite(brand);
  if (values.website && has(0.6)) values.email = deriveEmail(brand);
  if (values.website && has(0.4)) values.phone = derivePhone();
  // sometimes an email but no website (the case Mo called out)
  if (!values.website && has(0.25)) values.email = deriveEmail(brand);

  return { id: uid('row'), values, status: {} };
}

export function makeList(name: string, brands: string[], completeness: number): LeadList {
  return {
    id: uid('list'),
    name,
    createdAt: Date.now(),
    rows: brands.map((b) => makeRow(b, completeness)),
  };
}

export function seedLists(): LeadList[] {
  // Demo lists belong to a single student — labelled however they like.
  return [
    makeList('My Lead List', BRANDS_A, 0.7),
    makeList('Wholesale Prospects', BRANDS_B, 0.5),
  ];
}
