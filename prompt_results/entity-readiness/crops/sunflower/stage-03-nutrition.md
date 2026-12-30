# Stage 3 — Nutrition: good and bad

## Verdict: Partially functional (source-verified)

Nutrient uptake, sufficiency, harvest export, over-application burn and
denitrification are live and consume persisted soil state. The 50 lb/ac
reference is published and not silently replaced. Two calibration gaps remain:
no sunflower-specific recommendation/split and a 2,500 lb/ac uptake baseline
above the 2,200 lb/ac ceiling.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| N reference 50 lb/ac | `get_crop_guide`, `get_nutrient_status` | `nitrogen_reference_lb_ac` → `nitrogenRecommendationLbAc` | — | catalog value 50 | nutrient status row | — | `catalog/data/crops/sunflower.json`, `tools/registry/observability.ts#getNutrientStatus` | source-verified |
| Fertiliser application | `fertilise_field` | `fertilizerNutrientApplication` → soil N/P/K flux | work-order completion | `soil.nitrogenKgHa` etc. | `get_nutrient_status` sufficiency | `cash`/`crop_protection` or input ledger | `engine/fertilizer.ts#fertilizerNutrientApplication` | source-verified |
| Uptake curve | agronomy tick | `applyCropNutrientUptake` uses `cumulativeBetaUptake` / `betaUptakePeak` | `createAgronomySystem` | `stand.soilNutrientUptakeKgHa` | status `nutrientUptakeKgHa` | feed into daily quality | `engine/crop-nutrients.ts#applyCropNutrientUptake`, `engine/nutrient-demand.ts#cumulativeBetaUptake` | source-verified |
| N stress | agronomy daily quality | `nitrogenStressFactor` in `applyCropNutrientUptake` | daily tick | sufficiency ratio | `waterStressKy`/nutrient readout | `nutrientQuality` in quality product | `engine/yield.ts#nitrogenStressFactor` | source-verified |
| Harvest export | harvest completion | `settleCropNutrientsAtHarvest` with 0.03/0.015/0.02 lb per lb | `applyHarvestCompletion`/`applyCropWorkOrderCompletion` | soil pool debited, residues returned | — | nutrient mass balance | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| Oilseed basis | harvest/export | `convertYieldUnits(lb → lb)` and 30 lb/bu only for bushel math | harvest completion | lot unit `lb` | test weight 28–32 band | no 56/60 lb/bu mix | `engine/crop-quality.ts#oilseedLbPerBushel` | source-verified |
| Over-application | fertilise order | `N_BURN_RATIO_TRIGGER` 1.4× total demand, floor 0.3 | completion | soil N pool | burn penalty | yield/quality | `engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER` | source-verified |
| Denitrification / leaching | `get_nutrient_status`, nightly soil | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` | soil daily pass | soil N | mass balance | yield | `engine/soil.ts#dailyDenitrificationLossKgHa` | source-verified |
| Timed top-dress | `fertilise_field` stage | `isTopDressPastCutoff` | work-order gate | `growthStageAtApplication` | order warning | timing penalty | `engine/nutrient-timing.ts#isTopDressPastCutoff` | source-verified |
| Recommendation band | `get_small_grain_n_guidance` | `smallGrainNitrogenRecommendation` excludes sunflower | — | — | `UNKNOWN_CROP` | — | `engine/nutrient-recommendations.ts#smallGrainNitrogenRecommendation` | source-verified |

## End-to-end trace

- **Exposed.** `fertilise_field` is registered with `domain: 'field_work'`,
  `phase: 'M/A/E'`, and accepts the nutrient-product rate in lb/ac.
  `get_nutrient_status` (`observe`, `*`) publishes soil N/P/K, pH, lime
  status, sufficiency rows and `nitrogenRecommendationLbAc` from the catalog.
- **Executed.** `createFertilizerWorkOrder` resolves the rate into a
  `NutrientApplication` through `fertilizerNutrientApplication` and `care`
  checks the per-crop max rate via `fertilizerMaxRateLbPerAcre`. Completion
  posts the input ledger and moves the soil pool via `applyNutrientFlux`.
- **Uptake.** `applyCropNutrientUptake` grows the demand with
  `nutrientDemandForGddInterval` over `cumulativeBetaUptake`/`betaUptakePeak`
  shapes and the `UPTAKE_BASELINES` totals. It takes a Liebig minimum, applies
  burn factors and fixes N sufficiency through `nitrogenStressFactor`, so low
  soil N directly reduces the daily quality product (`nutrientQuality`).
- **Harvest export.** `settleCropNutrientsAtHarvest` computes
  `cropNutrientRemovalKgHa` at 0.03 lb N, 0.015 lb P2O5, 0.02 lb K2O per lb
  of seed — the unit is the sunflower lot's `lb` — and only exports the net
  removal above in-season uptake, capped by the available soil pool. This is
  the correct basis for a 28–32 lb/bu oilseed; there is no bushel conversion
  in the removal path.
- **Good vs bad.** Timed N within the beta uptake curve and lime to fix pH
  work; over-application moves the burn trigger, and a top-dress after the
  cutoff is refused/flagged through `isTopDressPastCutoff`. Fall N on wet
  ground loses N through `dailyDenitrificationLossKgHa` and is reconciled by
  `nutrientMassBalance`. Lime staleness adds a `limeStalenessYieldFactor`
  drag (3%).
- **Gaps.** `smallGrainNitrogenRecommendation` only accepts the small-grain
  set, so `get_small_grain_n_guidance` returns `UNKNOWN_CROP` for sunflower;
  the agent sees the raw `nitrogenReferenceLbAc: 50` but no band/split. The
  uptake baseline target is 2,500 lb/ac while the catalog ceiling is 2,200
  lb/ac; `cropNutrientYieldScale` prorates against actual potential, so this
  is a calibration/reporting mismatch, not an overdraw.

## Findings (this stage)

- F-06 (Medium): 2,500 lb/ac uptake baseline above the 2,200 ceiling.
- F-08 (Medium): no sunflower N recommendation band/split.

## Stage conclusion

The nutrient loop itself is solid and unit-correct. The remaining defects are
recommendation/calibration surface, not missing biology.

