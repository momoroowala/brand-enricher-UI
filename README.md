# Brand Enrichment UI

A self-contained UI/UX for the ATP brand-enrichment lead board. Upload a lead
list, map its columns, see what's present vs. missing per brand, and enrich the
gaps — one brand, a selection, or the top N — at three depths.

**Live demo:** https://momoroowala.github.io/brand-enricher-UI/

> **This is a UI/UX deliverable.** The backend is stubbed with a realistic
> simulator so every flow is fully clickable. Search the code for
> `WIRE BACKEND HERE` to find the seams where real calls go.

---

## Run it

```bash
npm install
npm run dev          # http://localhost:4123
```

Two demo lists (a single student's own, labelled however they like) are seeded on
first load. `sample_leads.csv` is included to test the upload → map → import flow.
Use the **Reset** button (top bar) to restore the demo and replay the enrichment
animation.

## Deploy (GitHub Pages)

Static export via `output: 'export'`. Pushing to `main` runs
`.github/workflows/deploy.yml`, which builds with `GITHUB_PAGES=true` (sets the
`/brand-enricher-UI` basePath) and publishes `out/` to Pages. Enable once under
**Settings → Pages → Source: GitHub Actions**.

## Stack

- **Next.js 14** (App Router) + TypeScript
- **AG Grid Community** — the lead board (inline edit, selection, sort, quick filter)
- **dnd-kit** — drag-a-field-chip-onto-its-column mapping with magnetic snap
- **framer-motion** — modal / toast / progress motion
- **zustand** — app state + enrichment orchestration (`lib/store.ts`)
- **Tailwind** — design tokens lifted from `infra/bobby-central` (olive + terracotta on cream)

## Map of the code

| Path | What it is |
|------|-----------|
| `lib/fields.ts` | **Field registry + enrichment depths.** Add a field here and it flows through the grid, mapping ribbon, and enrich modal automatically. |
| `lib/types.ts` | All domain types. The `EnrichResult` shape is the backend contract. |
| `lib/store.ts` | State + the enrichment run loop (concurrency, per-cell status, credit deduction, progress, toasts). |
| `lib/enrichSim.ts` | **The simulator.** `simulateEnrichRow()` is the function to replace. |
| `lib/mapping.ts` | Auto-detect: guesses field↔column with a confidence score. |
| `lib/parse.ts` | CSV/XLSX → `{ headers, rows }` via SheetJS. |
| `components/grid/` | AG Grid + cell renderers (status-aware cells). |
| `components/import/ImportStepper.tsx` | Upload → map (dnd ribbon) → preview → import. |
| `components/enrich/EnrichModal.tsx` | Depth + scope + what-will-fill + credit cost. |
| `components/settings/SettingsPanel.tsx` | Hunter / Prospeo API keys. |

## Wiring the real backend

The real enrichment lives next door in **`tools/brand_enrichment/`** (Python):
`website_discoverer.py`, `contact_enricher.py`, `contact_form_finder.py`,
`run_hunter_enrichment.py`. Expose those as an HTTP endpoint and replace the
simulator.

### 1. `lib/enrichSim.ts → simulateEnrichRow()`
Replace the fake body with a call to your endpoint. Keep the return shape:

```ts
{
  values:   Record<string, string>,   // field key -> found value
  notFound: string[],                 // fields attempted but not found
  creditsUsed: { hunter: number, prospeo: number },
}
```

The `depth` argument maps to: `website` → website only, `contact` → website +
email + phone + contact form, `full` → everything incl. decision-maker fields.
`plannedFields()` already tells you exactly which fields to attempt for a row
(it skips already-filled fields and gated fields with no key).

### 2. `components/settings/SettingsPanel.tsx`
On **Connect**, validate the key and fetch the real credit balance (replace
`MOCK_BALANCE`). Persist keys wherever you prefer (currently in-memory only).

### 3. Persistence
Lists currently live in memory (`lib/store.ts`). Point `bootstrap`,
`commitImport`, `updateCell`, and the enrich result writers at your DB/API.

## Design notes

- Tokens come from `infra/bobby-central` so this is visually native to the Ivy /
  Mr. Bobby family. Don't introduce new hex values — use the Tailwind tokens.
- Cell states are the heart of the UX: **filled / missing (┄┄) / enriching
  (shimmer) / just-filled (olive flash) / not-found (amber + retry)**.
- Decision-maker columns stay hidden until the matching API key is connected.
- Reduced-motion is respected globally.
