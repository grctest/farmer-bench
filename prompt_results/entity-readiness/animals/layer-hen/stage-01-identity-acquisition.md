# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_livestock` / `buy_livestock` entry in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `buyLivestock` exported from `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Catalog identity | `src/farmbench/catalog/data/animals/animals.json`: `id: layer`, `name: "Laying hen"`, `starter_head: 60`, `units: "60 starter, cap 1,500"`, `purchase_price_cents_per_head: 350`, feed/water/product/manure rates | source-verified |
| Distinct species | `SPECIES_ID_ALIASES` maps `hen`/`layers` -> `layer` but `chicken` -> `broiler` (`src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES`), so layer is not collapsed into a generic chicken | source-verified |
| Cap enforced | `HERD_CAPACITY_CAPS.layer = 1500` (`registry-livestock-sales.ts`, declared at the `HERD_CAPACITY_CAPS` table); `buyLivestock` sums existing `layer` head and rejects `currentHead + head > cap` with `HOUSING_CAP_EXCEEDED` before any ledger mutation | source-verified |
| Structure headroom | `checkHousingCapacity` is layered on top of the species cap for a named `housingId` | source-verified |
| Cash gate | `costCents = pricePerHead * head`, plus a three-day starter feed reserve booked to inventory; `INSUFFICIENT_FUNDS` before mutation | source-verified |
| Starter is a scenario convention | `starter_head` is a catalog display value consumed by the livestock guide; the prompt's 60-hen starter is not a `buyLivestock` default (`head` is caller-supplied and validated `>= minHead`) | source-verified |

## Trace

`buyLivestock` (`registry-livestock-sales.ts#buyLivestock`) -> validates species against the loaded animal catalog -> validates integer `head` -> species cap check -> housing capacity check -> derives age from `SPECIES_GROWTH_CURVES` (layer purchase age = `daysToMarket` = 126, explicitly so the spent-hen cull is reachable by elapsed time) -> debits cash through the ledger -> creates/updates the herd with `housing` seam `confined` or `range`.

## Findings

None. Notes:
- `createLivestockSystem` DOES exist in the current tree at `src/farmbench/engine/livestock.ts:368` (registered as a tick system in `src/farmbench/engine/systems.ts:194`); it is the daily livestock tick, not the acquisition path, so the prompt's parenthetical remains correct and the herd itself is instantiated by `buyLivestock`. [Enhancement pass: corrected - the earlier note claiming the symbol was absent was wrong.]
- Layer purchase age 126 is deliberate (`registry-livestock-sales.ts#buyLivestock` comment), so a bought flock reaches the 400-day spent threshold after 274 elapsed days - inside a 365-day horizon.
