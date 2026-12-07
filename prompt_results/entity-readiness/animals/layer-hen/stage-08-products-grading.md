# Stage 8 - Products and quality grading

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Catalog products | `animals.json`: layer products `eggs`, `spent-hens`, `manure`; egg base price 320c/dozen, spent hens 150c/head, manure 2c/kg (`src/farmbench/catalog/data/products/livestock.json`) | source-verified |
| Daily egg units | `daily_product_units_per_head: 0.85` x `layerProductionFactor` x `yieldMultiplier` / 4 per tick (`src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`) | source-verified |
| Integer dozens | Collect uses `unitsPerPriceUnit = 12` for eggs priced per dozen and books the lot in `egg` units (`src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`) | source-verified |
| Grade persisted | Egg lot carries `grade` (`free-range A` / `A` / `B` / `contaminated`), `storageQuality` stamp, `origin` (`registry-livestock.ts#eggLotGrade`, lot construction) | source-verified |
| Sale consumes lot truth | `eggShellQualityMultiplier` reads the persisted lot grade; `eggHousingPremiumMultiplier` reads persisted her herd housing; caller grade cannot upgrade (`registry-livestock-sales.ts#sellLivestockProduct`) | source-verified |
| Withdrawal at sale | `livestockSaleGate` runs for every livestock product sale before cash/inventory movement (`registry-livestock-sales.ts#livestockProductGateBlock`) | source-verified |
| Contamination | `floorEggContaminated` lots are `quarantined` with `hazardAssay: 'contaminated'` and floor the sale multiplier (`registry-livestock-sales.ts`, contamination floor) | source-verified |

## Trace

Night accrual -> `herd.productUnits` (+ per-product buckets) -> `collect` draws only the species' daily collectable product (`dailyCollectProducts('layer') = ['eggs']`), applies floor-egg loss, persists grade/storage/origin, books ledger-neutral inventory -> `sell_product` prices from lot grade x shell x housing premium x welfare multiplier, gated by withdrawal/standstill/traceability.

## Findings

None new. The one-grade-at-every-outlet property is enforced because sale pricing reads the persisted lot and herd, not arguments; `sell_product` ignores caller price keys.
