# Step 1 — Inventory entry points

List every place external data enters: catalog loads, tool args, provider payloads, persisted reads.

## Source-verified entry points

| Boundary | Entry symbol | Location |
|---|---|---|
| Catalog JSON | `readCatalogJson` / `validateCatalogValue` / `loadCatalogBundle` | `src/farmbench/catalog/validate.ts:52-62,28-49`; `catalog/loader.ts:167-224` |
| Tool arguments | `hasValidArgShape` / `validateToolArgs` / `invokeToolCore` | `runner/tool-validation.ts:74-77,39-71`; `runner/dispatcher.ts:1203-1228` |
| Provider payloads | `parseToolCallsFromText` / native tool calls | `providers/prompt.ts:684-731`; `providers/session.ts:799-830` |
| Persisted reads | `decodeJsonArtifact` / `parsePersistedState` / `parsePersistedScore` / `parsePersistedOutcome` / `parseSnapshotRow` | `persistence/persisted-json.ts:69-78,82-138,141-176,193-207`; `persistence/snapshot-storage.ts#parseSnapshotRow` |

## Source-verified detail

`catalog/loader.ts:167-224` fingerprints all catalog files (path + mtime), caches by fingerprint, then loads and validates each bundle member (calendar, crops, products, equipment, parcels, animals, markets, certifications, community, labour, apiary, finance, grain handling, events, documents, realism, sensors, varieties, water, land auctions, run modes).

`providers/prompt.ts:684-731` accepts fenced JSON or the raw text as a JSON document, requires `calls` to be an array when that key is present, requires each entry to be an object with a non-empty string `name`, and requires `args` to be an object (or absent → `{}`); otherwise it returns `{ calls: [], parseError }` — a structured rejection, not a throw.

`persistence/persisted-json.ts:82-138` validates clock ticks/yearIndex/day as finite numbers, phase as one of the four simulation phases, finance cash, ledger postings, land parcels, machinery, structures, inventory, fields, livestock, apiary, events, obligations, programs, notices, scheduled, workOrders, and optional memory/extendedSystems/coop records. It then returns `value as FarmState` — a deliberate load-bearing-shape check, not a full engine schema (`lat.md/error-model.md:39`).

## Proposed changes

None for the inventory itself. Schema coverage findings in [findings-and-fixes.md](findings-and-fixes.md) F1–F3.
