# Stage 03 - Nutrition: good and bad

**Verdict: Partially functional.** Beta-shaped uptake, Liebig sufficiency, burn factors and harvest export are live for sunflower in whole-field and zoned settlement. The reference nitrogen (50 lb/ac) is published and consumed by guidance, but the gross-uptake baseline targets 2,500 lb/ac - above the 2,200 lb/ac ceiling the crop can ever reach (SUF-11).

## Claim under test

Reference N is 50 lb/ac; fertiliser application, beta uptake and harvest export really move N/P/K; low sufficiency reduces the nitrogen stress factor; seed export uses the pound yield with the oilseed test-weight basis; over-application, stale lime, fall N on wet ground and a late top-dress are priced as bad practice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Reference N = 50 lb/ac | Present | `sunflower.json` `nitrogen_reference_lb_ac: 50`; consumed by `src/farmbench/engine/nutrient-recommendations.ts` (line 101 band), `tools/registry/observability.ts:1808`, `registry-work-orders.ts:1519`, `catalog/economics.ts:127` | source-verified |
| Fertiliser rate -> N/P/K | Live | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; unknown product ids rejected at the tool boundary | source-verified |
| Beta uptake shape and peak | Live | `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes.sunflower` ({N 3.2/3.2, P 4/2.2, K 2.8/3.8}); `#cumulativeBetaUptake` and `#betaUptakePeak` distribute demand over the elapsed GDD interval | source-verified |
| Uptake moves soil pools | Live | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` draws `min(soilDemand, pool)` per nutrient and writes through `applyNutrientFlux` | source-verified |
| N stress factor falls at low sufficiency | Live | `#applyCropNutrientUptake` -> `nitrogenStressFactor((uptake + fixation) / potential)` is the single writer of the N sufficiency channel | source-verified |
| Harvest export | Live | `crop-nutrients.ts#settleCropNutrientsAtHarvest` with `NUTRIENT_REMOVALS.sunflower` (lb basis, N 0.03, P2O5 0.015, K2O 0.02 lb/unit); export capped by the soil pool; residue returned to organic pools | source-verified |
| Oilseed test-weight basis | Not needed at export | Yield is already in pounds (`yieldUnit 'lb'`), so no lb->bu conversion enters nutrient removal; `oilseedLbPerBushel` is used in storage/haul/elevator instead | source-verified |
| Denitrification/leaching priced | Live | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` and `#nutrientMassBalance` run in the agronomy soil flux pass | source-verified |
| Lime correction and staleness | Live | `applyLime`/`phQualityFactor`; `soil-grading.ts#limeStaleStatus` + `#limeStalenessYieldFactor` (3% drag) | source-verified |
| Late top-dress priced | Live | `src/farmbench/engine/nutrient-timing.ts#isTopDressPastCutoff` treats flowering/grain_fill/mature as too late; `#splitNitrogenEfficacy` discounts same-stage passes | source-verified |
| 50 lb/ac not replaced by a generic default | Met for guidance | The reference is read from the sunflower row; the gross uptake baseline is a separate biological number (below) | source-verified |

## Finding

**SUF-11 (Low) - gross uptake baseline targets 2,500 lb/ac above the 2,200 lb/ac ceiling.** `src/farmbench/engine/nutrient-demand.ts#CROP_UPTAKE_BASELINES.sunflower` has `targetYield: 2500, targetYieldUnit: 'lb/ac'`, while `sunflower.json` caps yield at 2,200 lb/ac and `yieldPotential` uses that ceiling. `cropNutrientYieldScale` divides realized yield potential by the baseline target, so even a perfect stand only reaches 0.88 of the baseline's gross demand; the N/P/K baseline (112/42/126 kg/ha) is therefore never fully scaled into the season, understating gross demand by ~12% relative to a 2,200-based baseline. This is a calibration inconsistency, not a dead path. Exact fix and regression scenarios are in `findings-and-fixes.md`.

## Trace

- Tool: `fertilise_field` / `schedule_fertigation` -> `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` -> work order `effectData.kind: 'fertilize_soil'` -> `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `applyNutrients` on `field.soil`.
- Growth uptake: agronomy tick -> `applyCropNutrientUptake(soil, stand, gdd)` each phase.
- Harvest export: `applyHarvestCompletion` / `settleZonedHarvest` -> `settleCropNutrientsAtHarvest`.
- Persisted: `field.soil` pools plus `stand.soilNutrientUptakeKgHa`; validated by the soil invariant in `assertStateInvariants`.
- Observation: `get_field_status.soil` publishes N/P/K; `get_nutrient_status` and the N-guidance tools expose the reference band.
- Ledger: fertiliser purchase posts input cost; no direct nutrient ledger.
