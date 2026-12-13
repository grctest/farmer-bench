# Stage 03 - Nutrition: good and bad

**Verdict: Partially functional.** The 100 lb/ac reference, beta uptake, Liebig sufficiency, burn factors, fruit-set coupling and harvest export are live. One Medium finding: the gross-uptake baseline targets 25 t/ac (50,000 lb/ac), twice the 25,000 lb/ac catalog ceiling (PUM-08).

## Claim under test

Reference N is 100 lb/ac with no automatic credit. `fertilizerNutrientApplication`, `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake` and `settleCropNutrientsAtHarvest` must move N/P/K; `nitrogenStressFactor` must fall at low sufficiency; `nitrogenFruitSetFactor` must interact with fruit set. Over-application must penalise fruit set, and a manure plan must respect setbacks.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Reference N 100 lb/ac | Present | `pumpkin.json` `nitrogen_reference_lb_ac: 100`; read by N guidance/work-order planning/economics | source-verified |
| Fertiliser -> N/P/K | Live | `fertilizer.ts#fertilizerNutrientApplication`; unknown products rejected at the boundary | source-verified |
| Beta uptake and peak | Live | `nutrient-demand.ts#cropUptakeShapes.pumpkin`; `cumulativeBetaUptake`/`betaUptakePeak` | source-verified |
| Soil draw | Live | `crop-nutrients.ts#applyCropNutrientUptake` | source-verified |
| N stress factor | Live | `nitrogenStressFactor((uptake + fixation) / potential)` | source-verified |
| Fruit-set/N coupling | Live | `crop-nutrients.ts#nitrogenFruitSetFactor` for pumpkin: above a 1.25 ratio the factor falls to 0.5 (excess N grows vines). It is a quality channel, not a direct pollination multiplier - the pollination effect is separate (`pollinationFactor`) | source-verified |
| Harvest export | Live | `NUTRIENT_REMOVALS.pumpkin` (lb basis: N 0.004, P2O5 0.0015, K2O 0.003 lb/unit); `settleCropNutrientsAtHarvest` capped by the pool | source-verified |
| Denitrification / leaching | Live | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |
| Lime correction/staleness | Live | `applyLime`/`phQualityFactor`; `limeStaleStatus`/`limeStalenessYieldFactor` | source-verified |
| Manure setbacks | Live | `manure-application.ts#manureSetbackCheck`, winter ban, tool handler validation | source-verified |
| No self-fixation | Present | `pumpkin` has no `includesBiologicalNitrogenFixation`, so `cropNitrogenFixationFraction` is 0 | source-verified |
| Uptake baseline target coherent | **No** | `CROP_UPTAKE_BASELINES.pumpkin` has `targetYield: 25, targetYieldUnit: 't/ac'` = 50,000 lb/ac, while the catalog ceiling is 25,000 lb/ac (PUM-08) | source-verified |

## Finding

**PUM-08 (Medium) - uptake baseline targets twice the achievable yield.** `cropNutrientYieldScale` divides the stand's yield potential by the baseline target converted to the stand's unit (25 t/ac -> 50,000 lb/ac). A stand at the 25,000 lb/ac ceiling reaches scale 0.5, so gross N/P/K demand is halved for the whole season and sufficiency is easier to satisfy than intended. Exact fix in `findings-and-fixes.md`.

## Trace

- Tools: `fertilise_field`, `apply_manure`, `get_nitrogen_guidance` -> `createFertilizerWorkOrder`/`manure.ts` -> `applyFertilizerWorkOrder`/`applyManureToZones`.
- Growth: agronomy `applyCropNutrientUptake`.
- Harvest: `settleCropNutrientsAtHarvest`.
- Persisted: soil pools and stand uptake; soil invariant.
- Observation: `get_field_status.soil`, `get_nutrient_status`.
