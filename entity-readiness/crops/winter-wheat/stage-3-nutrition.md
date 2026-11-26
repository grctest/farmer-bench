# Stage 3 — Nutrition: good and bad

**Verdict: Fully functional.** The 90 lb/ac N reference, split-application efficacy, beta-shaped uptake, soil debit at harvest, stress coupling, and the bad-practice physics (denitrification/leaching, stale lime, late top-dress) are all live and consumed by the stand and lot settlement.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Catalog N reference is 90 lb/ac for this crop, not a generic default | `winter_wheat.json:103` (`nitrogen_reference_lb_ac: 90`); schema `schemas.ts:194-201` | source-verified | Exposed | pass |
| Fertilizer rates convert to N/P/K | `engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` | source-verified | Executed | pass |
| Beta uptake shape and peak exist for winter wheat | `engine/nutrient-demand.ts#cropUptakeShapes`, `#cumulativeBetaUptake`, `#betaUptakePeak`; winter_wheat rows at `:40,149,256` | source-verified | Effective | pass |
| Uptake debits the soil pool each tick; harvest export debits again | `engine/crop-nutrients.ts#applyCropNutrientUptake` called at `agronomy.ts:752-763`; `#settleCropNutrientsAtHarvest` at `crop-completion.ts:873-879` | source-verified | Effective | pass |
| Harvest export is capped by the available soil pool | `lat.md/crops.md:23` committed-artifact; implemented in `crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified + committed-artifact | Effective | pass |
| `nitrogenStressFactor` falls when sufficiency is low | `engine/yield.ts#nitrogenStressFactor:97`; consumed through `soil.ts#nutrientSufficiency` and the quality path | source-verified | Effective | pass |
| Split spring/autumn N changes persisted state, not a notice | `crop-operations.ts#applyFertilizerWorkOrder:180-229` (`splitNitrogenEfficacy`, `nitrogenEfficacy` scales `nitrogenKgHa`) | source-verified | Effective | pass |
| Late top-dress cut is enforced | `nutrient-timing.ts#isTopDressPastCutoff`, winter_wheat stages at `:236`; applied in `registry-work-order-planting.ts:688` and `crop-operations.ts:185-205` | source-verified | Effective | pass |
| Fall N on wet ground / denitrification and mass balance | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#nitrateCreditDecay` | source-verified | Effective | pass |
| Lime corrects pH; stale lime is priced | `soil.ts#applyLime`, `soil-grading.ts#limeStaleStatus` invoked at `crop-completion.ts:920-949` | source-verified | Effective | pass |
| Grain export at the 80 bu/ac ceiling debits N/P/K | `crop-completion.ts:868-879` (`harvestedYieldPerAcre` from the 80 bu/ac ceiling) → `settleCropNutrientsAtHarvest` | source-verified | Effective | pass |

## Full trace

**Public tool/action + exact schema.** `fertilise_field` (field_work, `*`) requires `field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAcre` (`registry.ts#REQUIRED_TOOL_ARGS:272-276`); optional `growthStageAtApplication` (accepted values are the `SplitNStage` table in `nutrient-timing.ts`), `incorporationPlanned`. `order_input` supplies fertilizer/lime inventory. `get_soil_status` publishes N/P/K/pH/lime status (`observability.ts:1214-1239`). (source-verified)

**Registration/availability predicate.** One `fertilise_field` entry; `TOOL_REGISTRY` uniqueness at `registry.ts:432-441`; `phase: '*'`; no hidden inventory prerequisite to *create* an order — the handler consumes inventory and rejects an unavailable product non-destructively (`crop-operations.ts#consumeFertilizerInventory`). (source-verified)

**Handler.** `registry-work-order-planting.ts#createPlantingWorkOrder` handles the staged-tag path; `crop-completion.ts#applyCropWorkOrderCompletion` dispatches `fertilize_soil` to `applyFertilizerWorkOrder` (`:1413-1415`), which scales N by `splitEfficacy * incorporationEfficacy` (`:202-229`) before `applyNutrients`. (source-verified)

**Engine mutation.** `field.soil.nitrogenKgHa/phosphorusKgHa/potassiumKgHa` and organic matter move via `soil.ts#applyNutrients`; `crop-nutrients.ts#applyCropNutrientUptake` writes `stand.soilNutrientUptakeKgHa` and returns a nutrient quality factor folded into `dailyQualityProduct`. Harvest calls `settleCropNutrientsAtHarvest` and returns the post-export soil. (source-verified)

**Scheduler/Night caller.** The fertilizer work order is bound to a machine/operator or queued (`registry-work-order-planting.ts`), executed by `scheduler/index.ts#runScheduler`; Night soil flux (mineralization, denitrification, leaching) runs in `agronomy.ts#createAgronomySystem`, registered in `systems.ts:178`. (source-verified)

**Persisted state + invariants.** Soil pools, `field.proteinInputs`, `field.lime`, and `stand.soilNutrientUptakeKgHa` persist across ticks and year boundaries; `assertStateInvariants` validates inventory reservations for fertilizer work orders (`state/invariants.ts:557-563`) and safe-integer quantities (`:892-894`). (source-verified)

**Observation/alert.** `get_field_status` publishes N/P/K/pH/lime status and `get_soil_status` publishes sufficiency rows (`observability.ts:256-272,1214-1239`); `observe-alerts.ts` surfaces overdue lime and wet-field notices. (source-verified)

**Ledger/NAV settlement.** `applyFertilizerWorkOrder` posts inventory→crop-nutrient ledger entries; soil N/P/K carry signed NAV adjustments (`lat.md/land-water.md` and `lat.md/finance.md` committed-artifacts). Nutrient stress reaches lot value via `stand.cumulativeQuality` at `crop-completion.ts#harvestQualityOverlay`. (source-verified + committed-artifact)

**Exact source symbols.** `catalog/data/crops/winter_wheat.json:103`; `fertilizer.ts#fertilizerNutrientApplication`; `nutrient-demand.ts#cropUptakeShapes`, `#cumulativeBetaUptake`, `#betaUptakePeak`; `crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`; `nutrient-timing.ts#isTopDressPastCutoff:244`; `yield.ts#nitrogenStressFactor:97`; `soil.ts#applyNutrients`, `#applyLime`, `#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `crop-completion.ts:180-229,752-763,868-879,920-949`. (source-verified)

**Findings touching this stage.** None unique to nutrition. WW-07 (Medium) affects the phenology coupling but not nutrient bookkeeping. See `findings-and-fixes.md`.
