# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional (technical).** The `dairy_cow` identity, 200000¢/head price, catalog facilities and 40-head ceiling are live; the 6-head minimum, facility selection through the public schema, a livestock guide tool, and genetic-merit persistence are not. Evidence class: `source-verified` unless marked otherwise.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| Catalog ID/display name/units/cycle | `animals.json` row: `dairy_cow`, `Dairy cow`, `6-40`, `283 d gestation, 305 d lactation, 60 d dry` | `src/farmbench/catalog/data/animals/animals.json:113-118` | source-verified |
| Acquisition 200000¢/head, 22 kg feed, 80 L water, 25 product units, 25 kg manure | catalog row | `animals.json:120-128` | source-verified |
| Freestall facilities (300/600 head) | `manure_facilities` rows keyed `species_id: dairy_cow` | `animals.json:205-227` | source-verified |
| Loader validates and rejects duplicate IDs / unknown facility species | `parseAnimalCatalog` | `src/farmbench/catalog/animals.ts:17-45`, `loadAnimalCatalog :9-14` | source-verified |
| `ANIMAL_IDS` symbol absent; current schemas are `AnimalDefinitionSchema`/`AnimalCatalogSchema` | schema table | `src/farmbench/catalog/schemas.ts:275,295-307` (DC-08) | source-verified |
| `buy_livestock` registered once, phase M/A/E, no livestock prerequisite | `buyLivestock` entry order 81.1 | `src/farmbench/tools/livestock/livestock.ts:23-34`; uniqueness `src/farmbench/tools/registry.ts:432-441` | source-verified |
| Schema admits `species`/`head` but not `housingId`; no min-6 check | fallback key set; `head > 0` only | `src/farmbench/tools/input-schema-fallbacks.ts:574-590`, `src/farmbench/tools/registry-types.ts:206-269`, `registry-livestock-sales.ts:1137,1160` (DC-06) | source-verified |
| 40-head ceiling enforced at purchase | `HERD_CAPACITY_CAPS.dairy_cow = 40`; check vs current head or housing capacity | `registry-livestock-sales.ts:1044-1052,1156-1191`; tick mirror `src/farmbench/engine/livestock-constants.ts:7-15` | source-verified |
| Price is catalog-derived and posted to ledger | `pricePerHead` from animal record; `postLedgerEntry` debit livestock/credit cash | `registry-livestock-sales.ts:1228-1233,1245-1253` | source-verified |
| Starter feed/water reserve, genetics row, optional parturition schedule | new-herd construction | `registry-livestock-sales.ts:1285-1339,1342-1378` | source-verified |
| `get_herd_status` publishes lactation/SCC/components/tank/mastitis/breeding/thermal | read tool fields | `src/farmbench/tools/registry/foundation.ts:100,363-486` | source-verified |
| `get_livestock_guide` not registered | grep across `src/farmbench/tools` | no matches (DC-09) | source-verified |
| `sire-dairy-001` 1200/45/38 reaches advisory `selectionIndex` only | catalog + genetics tool | `genetics.json:5-21`; `src/farmbench/engine/livestock-genetics.ts:137-148,218-250`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:218-235,757-782` (DC-01) | source-verified |
| Herd status / rail: 365-day horizon, canonical opening, standard ruleset | design + README | `lat.md/catalog.md:13-17`, `README.md:11-14` | committed-artifact |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `buy_livestock` (order 81.1, domain `livestock`, action `buy`, phase `M/A/E`). Generated closed schema from `fallbackArgKeysFor('buy_livestock')`: per-tool keys + `COMMON_TOOL_ARG_KEYS`; exposes `species`, `speciesId`, `head`, `headCount`, `housing` but **not** `housingId`. Aliases: `head`/`head_count` → `headCount`. | `livestock.ts:23-34`; `input-schema-fallbacks.ts:14,422-449,574-590`; `registry-types.ts:206-269`; `tool-validation.ts:39-71` |
| Registration / availability predicate | `TOOL_REGISTRY` sorted by `order`, duplicate names throw; `providerVisibleTools` excludes `placeholder===true`; `availableToolsForState` filters `available`/`prerequisite`/LIVESTOCK_ONLY set. `buy_livestock` has no `available` predicate (always visible); `manage_livestock` requires `state.livestock.length > 0`. | `registry.ts:380-441,498-522` |
| Handler | `buyLivestock(state,args,context)`: canonicalises species, validates safe-integer `head > 0`, resolves animal from `context.catalog`, checks housing/cap, derives age/bred/lactation from catalog (caller `ageDays`/`adult`/`bred` ignored), computes catalog price, posts ledger, creates or extends herd, appends genetics rows, optional parturition item. | `registry-livestock-sales.ts:1113-1416` |
| Engine mutation | New `HerdState` (id via `createId('herd', nextSequenceNumber)`), `valueCents`, 3-day feed/water starter reserve, `premisesId`, optional `lactationDay`, append `appendHerdMovement(kind:'purchase')`, `genetics` records, `scheduled` parturition, `finance.cashCents = accountBalanceCents(ledger,'cash')`. | `registry-livestock-sales.ts:1242-1392` |
| Scheduler / Night caller | No work order: purchase is synchronous. Subsequent lactation/disease/tank advancement is by `createLivestockSystem` → `advanceHerdForTick` on every tick, with Night-only gates. | `src/farmbench/engine/livestock.ts:332,510`; `src/farmbench/engine/livestock-tick.ts:536,681,752` |
| Persisted state + invariants | Herd and genetics persisted; `schemaVersion===1`, id uniqueness across 12 collections, non-negative safe-integer sweeps including `herd.head`, `herd.valueCents`, `productUnits`, `manureKg`. | `src/farmbench/engine/state/invariants.ts:811,910-915`; `src/farmbench/engine/state/invariants-livestock.ts:262-279` |
| Observation / alert | `get_herd_status` surfaces lactation, breeding, SCC, milk components, tank temp, mastitis, thermal band, care-due reasons with enabling tools. No guide tool (DC-09). | `foundation.ts:363-486`; `src/farmbench/engine/care.ts:235-280` |
| Ledger / NAV settlement | `postLedgerEntry` debit `livestock` / credit `cash`; cash resynced from ledger. NAV counts `herd.valueCents` in the `livestock` bucket plus a per-head health/condition delta. | `registry-livestock-sales.ts:1245-1253,1388-1391`; `src/farmbench/engine/scoring.ts:387-394,469-488` |
| Exact source symbols | `parseAnimalCatalog`, `AnimalCatalogSchema`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, `TOOL_REGISTRY`, `availableToolsForState`, `validateToolArgs`, `selectMatings`, `geneticsBookValueAdjustment` | as cited above |
| Evidence class | All `source-verified` (no runtime probe); horizon/config `committed-artifact` | README.md:3,11-14; lat.md/catalog.md |

## Gate notes

- **Exposed PARTIAL**: one registration, correct phase/domain, provider-visible; schema omits `housingId` (DC-06).
- **Reachable PARTIAL**: no hidden state for a basic purchase; facility binding not expressible; minimum 6 not enforced; `get_livestock_guide` absent.
- **Executed PASS**: synchronous handler mutation; no work-order dependency.
- **Effective PARTIAL**: price/cap/state correct; genetic merit does not affect production (DC-01).
- **Observable PARTIAL**: `get_herd_status` is rich; guide missing.
- **Settled/durable PASS**: ledger + cash + NAV + invariants.
- **Repeatable/economical PARTIAL**: repeat purchases work; no dairy-specific economic proof (DC-13).

Runtime behaviour was **not re-probed**; no dispatcher invocation was performed.
