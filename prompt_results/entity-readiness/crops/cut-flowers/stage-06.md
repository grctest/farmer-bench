# Stage 06 — Planting calendar: right, too early, too late

## Scope

Planting slope, soil-temperature gate, final planting coverage, four cuts preserved, replant work order, prevented-planting path.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_field`, `get_crop_guide`, `get_field_status` |
| Reachable | pass | planting window Apr 1–May 20 (`catalog` row); optimum Apr 10–May 5 |
| Executed | pass | `plantingDateYieldFactor` + `soilTemperatureGate` applied at planting (`crop-completion.ts` line ~853, `crop-zones.ts` line ~381) |
| Effective | partial | early/late slope exists (optimalDay 112, 0.003/day early, 0.006/day late) and soil gate at 5 °C; **no final planting date** (`finalPlantingCoverage` → `no_deadline_priced`, F-09) |
| Observable | partial | crop guide `finalPlantingDay: null`; `plantingWindow` published |
| Settled/durable | pass | planting fitness persisted on the stand |
| Repeatable | pass | replant path exists (`replant` work order via `createHarvestWorkOrder`/`createPlantingWorkOrder`) and re-creates the stand |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `plant_field` → `createPlantingWorkOrder` | source-verified |
| Schema | `{fieldId, cropId, varietyId?, seedRate?}` | source-verified |
| Registration | `src/farmbench/tools/registry-work-order-planting.ts` | source-verified |
| Availability predicate | planting window in catalog; soil temp ≥ 5 °C (slope); trafficable; population band | source-verified |
| Handler | `applyPlantCompletion` → `createCropStand` + `createFlowerCuttingState` | source-verified |
| Engine mutation | `plantingFitness` multiplies `yieldPotentialPerAcre`; `soilTemperatureGate` blocked vs penalised | source-verified |
| Scheduler/Night caller | `applyFieldOperationCompletion`; agronomy tick | source-verified |
| Persisted state/invariants | `stand.plantingDay`, `yieldPotentialPerAcre`, `flowerCutting.cycleStartDay` | source-verified |
| Observation/alert | field status `gddFraction`, `standGddAccrued`; planting-window warning via `outsideCatalogWindowWarning` | source-verified |
| Ledger/NAV | seed expense posts at booking (`seedExpenseCents`), seed SKU consumption | source-verified |
| Exact symbols | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` (cut_flowers at line 155), `#plantingDateYieldFactor`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/tools/registry-work-order-planting.ts` | source-verified |

## Detail

- `PLANTING_SLOPES.cut_flowers = { optimalDay: 112, lossPerDayEarly: 0.003, lossPerDayLate: 0.006, minSoilTempC: 5 }` — early cold planting and late planting both reduce fitness; late planting also compresses the four-cut GDD budget (see stage-04 arithmetic).
- `FINAL_PLANTING_DAYS` has no `cut_flowers` entry (`NON_RMA_FINAL_PLANTING_DAYS` lists cover_mix etc., not flowers) → `finalPlantingCoverage('cut_flowers', …)` returns `no_deadline_priced` (F-09).
- Prevented-planting insurance: `cropPolicyActiveFor` explicitly returns `false` for `isFlowerCropId` (no RMA bushel policy for ornamental bunches), so prevented-planting indemnity is N/A by design; the harvest path still checks `preventedPlantingEncumbranceAcresForCrop`.
- Replant: `replant` work order re-binds seed/labour/machine and produces a new stand through `applyPlantCompletion` (not a notice).

## Status

**Partially effective** — slope + soil gate live; no final planting deadline (F-09). Evidence: `source-verified`; runtime not probed.
