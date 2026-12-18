# Stage 3 — Nutrition: good and bad

Verdict: **fully functional** (all gates pass). Evidence: source-verified.
Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `fertilise_field`, `apply_manure`, `apply_soil_amendment`, `variable_rate_apply`, `get_soil_report`, `get_nutrient_status`; generated schemas from `tools/registry.ts#fallbackInputSchema` + `REQUIRED_TOOL_ARGS`. |
| Registration / availability | field-work entries phase `M/A/E`; `apply_manure` phase `*` (`registry/manure.ts`); read tools phase `*`. |
| Handler → engine mutation | `fertilizer.ts#fertilizerNutrientApplication`, `soil.ts#applyNutrients`/`#applyLime`, `crop-nutrients.ts#applyCropNutrientUptake` + `#settleCropNutrientsAtHarvest`, `nutrient-demand.ts#cumulativeBetaUptake`/`#betaUptakePeak`. |
| Scheduler / Night caller | `agronomy.ts#createAgronomySystem` draws uptake each tick; `crop-completion-harvest.ts` exports at harvest; `finance-night` accrues input costs. |
| Persisted state / invariants | `field.soil.nitrogenKgHa/phosphorusKgHa/potassiumKgHa`, `stand.soilNutrientUptakeKgHa`, `field.prescriptions`; finite/bounds invariants in `state/invariants-sensing-marketing-water.ts`. |
| Observation / alert | `get_soil_report` sufficiency rows; split-N/readout alerts in `scheduler.md#Work-order planning helpers`; `observability.ts#get_field_status` N stress. |
| Ledger / NAV | fertilizer/manure/lime applied through `ledger.ts#postLedgerEntry`; soil N/P/K signed into `scoring.ts#environmentalQualityBreakdown`. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| 200 lb/ac highest N reference | `catalog/data/crops/potato.json#nitrogen_reference_lb_ac`; `registry/observability.ts` publishes `nitrogenReferenceLbAc` | committed-artifact + source-verified | present and published |
| Uptake curve is stage-shaped and concentrated near a peak | `nutrient-demand.ts#SHAPES.potato` (N 2.8/3.2), `#cumulativeBetaUptake`, `#betaUptakePeak`; `crop-nutrients.ts#applyCropNutrientUptake` | source-verified | live; a single early application cannot satisfy late demand |
| N/P/K and stress really move | `crop-nutrients.ts#applyCropNutrientUptake` draws Liebig `min` + burn factors + `#nitrogenStressFactor`; `settleCropNutrientsAtHarvest` exports net removal capped by the soil pool | source-verified | live |
| Excess N delays maturity / hollow-heart grade | `crop-quality.ts#potatoExcessNitrogenGradeFactor` (reference `200 × 1.12085` kg/ha, ≤8 % haircut above 1.5×); `crop-completion-harvest.ts#excessNitrogenHarvestOverlay` | source-verified | live at harvest; "excess N causes hollow heart" is a provisional grade proxy, not a visible defect model |
| Fall N on wet ground denitrifies/leaches | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#splitNitrogenEfficacy` | source-verified | live gates and retention factors |
| Lime corrects pH with a staleness clock | `soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#soilGradingQualityFactor` | source-verified | live |
| Manure setbacks / stewardship records | `registry/manure.ts#apply_manure` (setbacks + winter rules, unsafe applications recorded with reduced efficacy); `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`ware_potato` documents) | source-verified | live |
| Potato fixes its own N? | `nutrient-demand.ts#cropNitrogenFixationFraction` — potato has no fixation fraction | source-verified | correctly not modeled |

No open findings. The 450 cwt/ac uptake baseline (`nutrient-demand.ts#UPTAKE_BASELINES.potato`)
is provisional and differs from the 550 cwt/ac harvest ceiling; both are published
separately and the difference is not a hidden gate.
