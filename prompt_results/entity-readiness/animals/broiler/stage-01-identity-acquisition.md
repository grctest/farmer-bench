# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `src/farmbench/catalog/data/animals/animals.json`: `id: broiler`, `name: "Broiler"`, `units: "300-2,500/batch"`, `housing: "brooder/pen"`, feed starter/grower/finisher, products `meat-chicken` + `manure`, `daily_product_units_per_head: 0`, `purchase_price_cents_per_head: 400` | source-verified |
| Distinct from layer | `chicken` aliases to `broiler`, `hen`/`layers` to `layer` (`src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES`) | source-verified |
| Batch bounds | `HERD_MIN_CAPACITY_CAPS.broiler = 300` and `HERD_CAPACITY_CAPS.broiler = 2500` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`); below-min returns `BATCH_BELOW_MINIMUM`, over-cap `HOUSING_CAP_EXCEEDED` | source-verified |
| Cash gate | Purchase debits 400c/head plus a 3-day starter feed reserve, `INSUFFICIENT_FUNDS` before mutation | source-verified |
| Provider visibility | `buy_livestock` through `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified |

## Trace

`buyLivestock` -> catalog species -> integer head -> 300 minimum -> species cap 2,500 -> optional structure capacity -> age for broilers starts at 0 (`curveMaturityDays = 0`, deliberately, so the age clock advances through the 63-day grow-out) -> ledger -> herd created.

## Findings

None new. `createLivestockSystem` is not present under that name in the current tree (the herd is created by the acquisition handler, as in the layer audit).

**Enhancement pass - invalidated:** `createLivestockSystem` does exist at `src/farmbench/engine/livestock.ts:368` and is wired as the tick system from `src/farmbench/engine/systems.ts:194`; the herd is indeed created by `buyLivestock`. The prompt's premise is accurate and no correction is needed.
