# Stage 1 — Identity, catalog and acquisition

**Verdict: Mostly functional** (SW-02 alias-collapse). Source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `swine`/`Swine`, 30000¢/head, 0–100 head, 8 sows | `catalog/data/animals/animals.json`, `engine/livestock-constants.ts:56`, `registry-livestock-sales.ts:1318` | source-verified |
| `parseAnimalCatalog` loads distinct species; `ANIMAL_IDS` includes `swine` | `catalog/animals.ts:17`, `catalog/schemas.ts` | source-verified |
| `buy_livestock` schema (head, facility) provider-visible | `tools/livestock/livestock.ts:99`, `tools/registry.ts:578/:714/:736` | source-verified |
| `swine_finish`/`pig`/`hog` alias → `swine` | `registry-livestock-sales.ts:1360-1367` | source-verified |
| 3 facility variants resolvable with own caps/costs | `engine/livestock-constants.ts`, `catalog/data/facilities` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` with `speciesId`, `head`, `housing`/`housingId`; `get_livestock_guide` publishes gestation/ration/growth/forecast.
- **Registration/availability:** one livestock-domain entry; no hidden prerequisite for an empty farm.
- **Handler:** `buyLivestock` canonicalizes species (`registry-livestock-sales.ts:1360`), rejects sub-min/over-cap/full facility before ledger (`:1416-1504`).
- **Engine mutation:** `createLivestockSystem` (`engine/livestock.ts`) creates stable herd ids; ledger debits livestock/equipment, credits cash.
- **Scheduler/Night:** synchronous buy; later ticks via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** `head`, `speciesId`, `housing`, reserves; `state/invariants.ts:104`.
- **Observation/alert:** herd status after purchase; no pre-purchase setback brief (SW-04).
- **Ledger/NAV:** 30000¢/head posted once; herd value in `engine/scoring.ts`.
- **Exact symbols:** `parseAnimalCatalog` `catalog/animals.ts:17`; `canonicalSpeciesId` `registry-livestock-sales.ts:1360`; `HERD_CAPACITY_CAPS` `:1315`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Distinct species and price/caps enforced (pass). Alias resolves to one track, not a hidden species (SW-02: nursery/sow roles collapsed). Facility variants distinct (pass).
