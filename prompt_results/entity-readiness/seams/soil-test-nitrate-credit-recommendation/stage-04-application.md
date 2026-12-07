# Stage 4 — Application

The fertiliser order debits inventory and cash once and
`applyCropNutrientUptake` sees the credited pool.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Fertiliser order | `fertilise_field` / N work order in `registry-work-orders.ts`, `field-work.ts` | source-verified `field-work.ts:1243-1250`, `registry-work-orders.ts:1429-1499` |
| Credited-rate warning | under-rate flagged `corn_underfed` against the credited recommendation | source-verified `registry-work-orders.ts:1494-1498` |
| Uptake consumer | `applyCropNutrientUptake(amendedSoil, stand, gdd)` | source-verified `src/farmbench/engine/agronomy.ts:1375-1377` |
| Sufficiency | `nitrogenStressFactor((uptake+fixation)/potential)` | source-verified `src/farmbench/engine/crop-nutrients.ts:244-265` |
| Pool read | `soil.nitrogenKgHa` | source-verified `crop-nutrients.ts:250-255` |
| Soil flux | `applyNutrientFlux` removes uptake | source-verified `crop-nutrients.ts:267-275` |
| Quality output | `nutrientQuality` = min sufficiency × burn factors | source-verified `crop-nutrients.ts:298-314` |

## Trace

The N order reads the latest completed test, derives the credited rate and
warns when the caller's rate is below it (`registry-work-orders.ts:1440-1498`).
Because settlement (stage 2) has written the credited nitrate into
`field.soil`, the daily agronomy pass sees it in `amendedSoil` and
`applyCropNutrientUptake` draws it as uptake, producing `nutrientQuality`
(`agronomy.ts:1377`, `crop-nutrients.ts:192-322`). The fertiliser expense posts
through the order's own ledger entry once per order.

## Gates

- Exposed: **pass** (order tool provider-visible).
- Reachable: **pass** (inventory, cash, work order).
- Executed: **pass** (inventory/cash debited once).
- Effective: **pass in the sense that the pool is seen**, but the pool is
  inflated by F1, so the "credited pool" the crop draws from is larger than the
  true measured supply.
- Double-application of the same nitrate: **fail** see F1/F2.
