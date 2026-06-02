import { FIELDS } from './fields';

/**
 * Keyword signatures for auto-detecting which uploaded column maps to which
 * field. Order matters only for tie-breaks; we score by best keyword hit.
 */
const SIGNATURES: Record<string, string[]> = {
  brand: ['brand', 'company', 'name', 'seller', 'vendor', 'supplier', 'account'],
  amazonUrl: ['amazon', 'listing', 'product url', 'store', 'storefront', 'amzn', 'amazon link'],
  website: ['website', 'url', 'domain', 'site', 'homepage', 'web'],
  email: ['email', 'e-mail', 'mail', 'contact email'],
  phone: ['phone', 'tel', 'mobile', 'number', 'cell'],
  contactForm: ['contact form', 'form', 'contact page', 'contact us'],
  dmName: ['owner', 'founder', 'decision', 'ceo', 'principal', 'first name', 'full name'],
  dmEmail: ['dm email', 'personal email', 'direct email'],
  dmPhone: ['direct phone', 'dm phone', 'direct dial', 'mobile direct'],
};

const FIELD_KEYS = new Set(FIELDS.map((f) => f.key));

function normalize(s: string): string {
  return s.toLowerCase().replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Returns the best-guess field key for a header plus a 0..1 confidence.
 * "amazon url" exact-ish -> high; a loose single-word hit -> medium.
 */
export function guessField(header: string): { field: string | null; confidence: number } {
  const h = normalize(header);
  if (!h) return { field: null, confidence: 0 };

  let best: { field: string | null; confidence: number } = { field: null, confidence: 0 };

  for (const [field, keywords] of Object.entries(SIGNATURES)) {
    if (!FIELD_KEYS.has(field)) continue;
    for (const kw of keywords) {
      let score = 0;
      if (h === kw) score = 1;
      else if (h === kw.replace(/\s+/g, '')) score = 0.97;
      else if (h.includes(kw)) score = kw.includes(' ') ? 0.9 : 0.78;
      else if (kw.includes(h) && h.length >= 3) score = 0.6;
      if (score > best.confidence) best = { field, confidence: score };
    }
  }
  return best;
}

/**
 * Auto-detect a full mapping for a header row. Guarantees each field is used
 * at most once (the highest-confidence column wins a contested field).
 */
export function autoDetectMapping(headers: string[]): {
  mapping: Record<number, string | null>;
  confidence: Record<number, number>;
} {
  const guesses = headers.map((h, i) => ({ i, ...guessField(h) }));
  // Resolve collisions: a field can only be claimed by its strongest column.
  const claimed: Record<string, number> = {};
  for (const g of [...guesses].sort((a, b) => b.confidence - a.confidence)) {
    if (!g.field || g.confidence < 0.5) continue;
    if (claimed[g.field] === undefined) claimed[g.field] = g.i;
  }
  const mapping: Record<number, string | null> = {};
  const confidence: Record<number, number> = {};
  for (const g of guesses) {
    const owns = g.field && claimed[g.field] === g.i;
    mapping[g.i] = owns ? g.field : null;
    confidence[g.i] = owns ? g.confidence : 0;
  }
  return { mapping, confidence };
}
