# Stage 03 - Nutrition: good and bad

**Verdict: Fully functional, with one Medium credit gap (DRY-10).** The 40 lb/ac reference, beta uptake, Liebig sufficiency, fixation fraction, excess-N fruit-set penalty, burn factors and harvest export are live. The legume N credit dry bean should bank for the next crop is not applied.

## Claim under test

Reference N is 40 lb/ac. `fertilizerNutrientApplication`, `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake` and `settleCropNutrientsAtHarvest` must move N/P/K, and `nitrogenStressFactor` must respond at this lower target. Good practice is modest timed N with lime; bad is over-application that delays maturity and raises harvest moisture, stale lime, fall N on wet ground or assuming zero fertility. Manure setbacks and Sclerotinia-programme label compliance must hold.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Reference N 40 lb/ac | Present | `dry_bean.json` `nitrogen_reference_lb_ac: 40`; read by N guidance and work-order planning | source-verified |
| Fertiliser -> N/P/K | Live | `fertilizer.ts#fertilizerNutrientApplication` | source-verified |
| Beta uptake and peak | Live | `nutrient-demand.ts#cropUptakeShapes.dry_bean`; `cumulativeBetaUptake`/`betaUptakePeak` | source-verified |
| Soil draw | Live | `crop-nutrients.ts#applyCropNutrientUptake` | source-verified |
| N stress factor | Live | `nitrogenStressFactor((uptake + fixation) / potential)` | source-verified |
| Biological fixation | Live | Baseline `includesBiologicalNitrogenFixation`, fraction 0.64; `cropNitrogenFixationFraction` suppresses fixation as soil N rises above 60 kg/ha | source-verified |
| Excess N -> fruit-set penalty | Live | `nitrogenFruitSetFactor` for dry bean: above a 1.25 soil-N/demand ratio the factor falls to 0.5 | source-verified |
| Harvest export | Live | `NUTRIENT_REMOVALS.dry_bean` (lb basis, N 0.04, P2O5 0.01, K2O 0.02 lb/unit); `settleCropNutrientsAtHarvest` capped by the pool | source-verified |
| Denitrification / leaching | Live | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |
| Lime correction/staleness | Live | `applyLime`/`phQualityFactor`; `limeStaleStatus`/`limeStalenessYieldFactor` | source-verified |
| Manure setbacks | Live | `manure-application.ts#manureSetbackCheck`, winter ban, tool validation | source-verified |
| Dry-bean legume N credit banked | **No** | `LEGUME_N_CREDIT_LB_AC.dry_bean = 15`, but both `legumeNCreditForCrop` call sites are gated to `crop.id === 'soybean'` (`crop-completion-harvest.ts:624`, `crop-zone-commit.ts:635`) (DRY-10) | source-verified |

## Finding

**DRY-10 (Medium) - the dry-bean legume N credit is unreachable.** The engine publishes 15 lb/ac for dry bean in `LEGUME_N_CREDIT_LB_AC`, but the only harvest-credit writers require the harvested crop to be soybean. A harvested dry-bean stand therefore returns no N credit to the following crop, unlike soybean after the same field. The catalog's own `nitrogen_credit_lb_ac` is null, so the two authorities disagree as well.

## Trace

- Tools: `fertilise_field`, `apply_manure`, `get_nitrogen_guidance` -> work orders/handlers.
- Growth: agronomy `applyCropNutrientUptake`.
- Harvest: `settleCropNutrientsAtHarvest` plus the soybean-only legume credit branch.
- Persisted: soil pools, stand uptake; soil invariant.
- Observation: `get_field_status.soil`, `get_nutrient_status`.
