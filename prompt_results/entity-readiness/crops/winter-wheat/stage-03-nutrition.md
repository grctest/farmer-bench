# Stage 3 - Nutrition: good and bad

## Stage question

Does the 90 lb/ac N reference for winter wheat actually drive a working nutrient loop: product-rate conversion, beta-shaped in-season uptake, P/K sufficiency, N stress on yield, harvest export that debits the soil pool, lime correcting pH, and denitrification/leaching on wet fall N - and is over-application or late top-dress priced?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:571`), `apply_lime` (`field-work.ts:571-620` order block), `get_nutrient_status` (`observability.ts:2542`). |
| Reachable | Pass | Products and inventory exist; fertilizer SKUs are catalog rows; cash can buy inputs. |
| Executed | Pass on the field path; absent on the zone path | `applyFertilizerWorkOrder` settles whole-field applications; `advanceZoneTick` never draws nutrients (`src/farmbench/engine/crop-zones.ts:653-693`). |
| Effective | Partial | Field-stand uptake/stress/export are live; the zone stand neither draws nor exports nutrients. |
| Observable & recoverable | Pass | `get_nutrient_status` publishes pools, sufficiency and the catalog N reference; `INSUFFICIENT_INVENTORY`/`RATE_ABOVE_MAX` rejects are non-destructive. |
| Settled & durable | Pass on field path | Nutrient pools are persisted and reconciled by `nutrientMassBalance`. |
| Repeatable & economical | N/A | See Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| 90 lb/ac N reference comes from the catalog | `src/farmbench/catalog/data/crops/winter_wheat.json` (`nitrogen_reference_lb_ac: 90`) | source-verified | Confirmed |
| The recommendation is crop-specific, not corn MRTN | `src/farmbench/engine/nutrient-recommendations.ts:84` (`SMALL_GRAIN_N_CROPS` includes `winter_wheat`), `97-...` (`smallGrainNitrogenRecommendation`), consumed at `src/farmbench/tools/registry/observability.ts:2232` and `src/farmbench/tools/registry-work-orders.ts:1517` | source-verified | Confirmed |
| Product rate converts to N/P/K | `src/farmbench/engine/fertilizer.ts:50-85` (`fertilizerNutrientApplication`) called from `src/farmbench/engine/crop-operations.ts:450-540` (`applyFertilizerWorkOrder`) | source-verified | Confirmed |
| Uptake shape is crop-specific | `src/farmbench/engine/nutrient-demand.ts:53-57` (winter wheat beta shapes), `617` (`cumulativeBetaUptake`), `683` (`betaUptakePeak`) | source-verified | Confirmed |
| In-season uptake draws the soil pool | `src/farmbench/engine/crop-nutrients.ts:192-...` (`applyCropNutrientUptake`), called at `src/farmbench/engine/agronomy.ts:1377` | source-verified | Field stand only |
| N sufficiency feeds stress | `src/farmbench/engine/crop-nutrients.ts:263` (`nitrogenStressFactor`), `src/farmbench/engine/yield.ts:102` | source-verified | Field stand only |
| Harvest export settles the pool | `src/farmbench/engine/crop-nutrients.ts:331` (`settleCropNutrientsAtHarvest`), called from `src/farmbench/engine/crop-completion.ts:1509` and `src/farmbench/engine/crop-completion-harvest.ts:609` | source-verified | Whole-field path only |
| Zone harvest exports nothing | `src/farmbench/engine/crop-zones.ts:991-1200` (`harvestZone`) has no nutrient settlement; `src/farmbench/engine/crop-zone-commit.ts:433-580` posts the lot directly | source-verified | **Gap** |
| Wet fall N is penalised | `src/farmbench/tools/work-order-planning.ts:388-433` (`fallNitrogenOrderCheck`) called at `src/farmbench/tools/registry-work-orders.ts:1631`; `src/farmbench/engine/soil.ts:891` (`dailyDenitrificationLossKgHa`), `1001-1007` (`nutrientMassBalance`) | source-verified | Confirmed |
| Split-N timing is rewarded/penalised | `src/farmbench/engine/crop-operations.ts:484-505` (`splitNitrogenEfficacy` from staged passes) | source-verified | Confirmed |
| Lime corrects pH | `src/farmbench/engine/soil.ts#applyLime`; `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`; staleness `src/farmbench/engine/soil-grading.ts#limeStaleStatus` | source-verified | Confirmed |

## End-to-end trace

1. Public tool: `fertilise_field` -> `start_work_order` (operation `fertilize`) -> scheduler completion.
2. Schema/registration/availability: required alternatives `field_id`, `product_id`, `rate_lb_ac` (`src/farmbench/tools/registry.ts:284-296`); phase `M/A/E`.
3. Handler: `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:450`).
4. Engine mutation: `fertilizerNutrientApplication` -> `applyNutrients` (+ acidification via `acidificationPhDelta`), inventory consumption.
5. Scheduler/Night: agronomy tick calls `applyCropNutrientUptake` (`agronomy.ts:1377`); harvest calls `settleCropNutrientsAtHarvest`.
6. Observation: `get_nutrient_status` (`observability.ts:2542-2610`) and field status N/P/K rows.
7. Ledger/NAV: input purchase and application costs post to the ledger; standing-crop NAV uses the stand.
8. Invariants: soil state checked by `assertSoils`; `nutrientMassBalance` reconciles pools.

## Source-verified specifics

- Winter wheat has explicit uptake shapes for N/P/K (`nutrient-demand.ts:53-57`) and baseline/demand entries at `nutrient-demand.ts:176`, `315`.
- The N recommendation is the catalog 90 lb/ac band (with a split plan) published to the agent; it is not replaced by the corn MRTN curve.
- Uptake is `min(N,P,K sufficiency)` (Liebig), times burn factors, so one abundant nutrient cannot mask another's shortage.
- Fall N after run day 274 without explicit form/inhibitor/forecast inputs is gated; a wet fall application is priced through denitrification.
- The harvest export is capped by the available soil pool so a high realized yield cannot overdraw it (`settleCropNutrientsAtHarvest`).

## Gaps

- On the shipped zoned field, winter wheat growth draws no nutrients and harvest exports none: `advanceZoneTick` and `harvestZone` skip both (`crop-zones.ts:653-693`, `991-1200`). The nutrient loop therefore does not run for the benchmark's only field (WW-C01/WW-H07).
- Nutrient response magnitudes remain provisional (`src/farmbench/engine/crop-nutrients.ts#nutrientCalibrationHooks`).
