# Stage 1 - Identity, catalog and acquisition

**Verdict: pass (source-verified).** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Catalog id/name | `dairy_cow`, "Dairy cow" | `catalog/data/animals/animals.json` row `id: dairy_cow`, `name: "Dairy cow"`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` includes `dairy_cow` | source-verified | met |
| Acquisition cost | 200000¢/head | `animals.json` `purchase_price_cents_per_head: 200000` | source-verified | met |
| Herd range | 6-40 head | `animals.json` `units: "6-40"`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS.dairy_cow = 6`; `#HERD_CAPACITY_CAPS.dairy_cow = 40`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS.dairy_cow = 40` | source-verified | met |
| Catalog parse | `parseAnimalCatalog` loads it | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` validates via `AnimalCatalogSchema`, rejects duplicate animal/manure ids and a facility naming an unknown species | source-verified | met |
| Buy schema | head count + facility fields | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` `buy_livestock` `inputSchema`: `species` (dairy_cow admitted), `head`, `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred` | source-verified | met |
| Capacity at purchase | 40 enforced | `registry-livestock-sales.ts#buyLivestock` checks `currentHead + head > HERD_CAPACITY_CAPS[speciesId]` before any mutation, then the bound structure's `checkHousingCapacity` | source-verified | met |
| Guide/status publish cycle, ration, forecast | yes | `src/farmbench/tools/livestock/livestock.ts#getLivestockGuide`: ration (`required/substitutes/tmrComponents`), cycle (283 gestation, 305 lactation, 60 dry, dry-off day 245, peak band), live weather forecast, prerequisites. Per-herd fields via `get_herd_status`/`HerdDetailView` | source-verified | met |
| Genetics `sire-dairy-001` | milk 1200, fat 45, protein 38 | `catalog/data/genetics/genetics.json` row `sire-dairy-001`, `epds.milk_lb 1200`, `fat_lb 45`, `protein_lb 38` | source-verified | met |
| Purchased cow merit persists | yes, affects later lactations | `buyLivestock` appends a `GeneticsRecordState` per purchased head from the catalog dairy reference (dam preferred: `dam-dairy-001`, milk 900); `src/farmbench/engine/livestock-genetics.ts#dairyPeakYieldKgForHerd` reads active dairy records and scales peak yield by a bounded ±cap share, and `src/farmbench/engine/livestock-tick.ts` calls it for dairy product units | source-verified | met (wiring), effect size not measured |

## Trace

- Tool: `buy_livestock` (`livestock` domain, phases M/A/E, `available: state.livestock.length > 0`? no - buy is listed unconditionally until a herd exists through `availableToolsForState`; registry entry order 81.1).
- Handler: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- Engine: catalog price via `parseAnimalCatalog` row; `#purchaseLactationDay` (`src/farmbench/engine/dairy-operations.ts`) clamps a caller lactation day to 0..305 and returns 0 unless `lactating === true`, so a bare `lactationDay` is echoed as ignored.
- Persisted: `HerdState` (head, speciesId, lactationDay, valueCents), `state.genetics.records`, ledger cash/inventory.
- Observation: `get_livestock_guide`, `get_herd_status`, `manage_dairy action=get_dairy_status`.
- Invariants: `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` bounds lactationDay (`>=0` safe integer), scc (finite `>=0`), mastitis (safe integer `>=0`), tankTempC (-50..100).

## Notes / limits

- `HERD_HOUSING_CAPS` and `HERD_CAPACITY_CAPS` are duplicated tables by design (engine must not import tools). They agree for dairy at 40.
- The catalog `units` string is descriptive; the enforced minimum lives in `HERD_MIN_CAPACITY_CAPS` and the maximum in the two cap tables, so a catalog edit alone does not move the gate.
- A purchase seeds genetics from the **dam** reference, not `sire-dairy-001`; the sire reaches `selectionIndex` only through mating/selection paths (`selectMatings` is advisory).
- The dairy catalog row carries no purchase age or adult flag, so a bought cow has no `daysSinceBirth` (D-F13): see stage 6 for the breeding/lifespan consequences.
