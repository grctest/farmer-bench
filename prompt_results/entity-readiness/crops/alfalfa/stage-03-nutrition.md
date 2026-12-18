# Stage 3 — Nutrition: good and bad

Verdict: **fully functional**. Evidence: source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `fertilise_field`, `apply_lime`, `apply_manure`, `manage_input`/`order_input`, `get_nutrient_status`. |
| Reachable | pass | rates validated against catalog profiles; seed/lime/manure lots from inventory. |
| Executed | pass | `applyFertilizerWorkOrder`/`applyLimeWorkOrder` settle effects; uptake runs each tick in `createAgronomySystem`. |
| Effective | pass | P/K into the stand, N demand zero via fixation; harvest export debits removal. |
| Observable | pass | `get_nutrient_status`, field status sufficiency, `recommend_lime`. |
| Settled/durable | pass | soil pools and uptake ledger validated by invariants. |
| Repeatable | pass | uptake curve and removal profile are pure and replay-stable. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| No N credit/reference invented | `alfalfa.json#nitrogen_credit_lb_ac/#nitrogen_reference_lb_ac` null; `crop-completion.ts:840-843` credits only soybean; `settleCropNutrientsAtHarvest` applies fixation not a soil credit | source-verified + committed-artifact |
| N fixation fraction 1 for alfalfa | `nutrient-demand.ts#cropUptakeBaseline.alfalfa.biologicalNitrogenFixationFraction:1`; `crop-nutrients.ts#applyCropNutrientUptake` (fixation = potential × fraction); `#settleCropNutrientsAtHarvest:343-348` | source-verified |
| P/K beta uptake live | `nutrient-demand.ts#cropUptakeShapes.alfalfa`, `#cumulativeBetaUptake`, `#betaUptakePeak`; `crop-nutrients.ts#applyCropNutrientUptake` | source-verified |
| Removal debits at each cut | `crop-completion-harvest.ts:830-836` calls `settleCropNutrientsAtHarvest` on every harvest; per-cut yield re-enters the pool via regrowth (whole-field branch) | source-verified |
| Lime to correct pH | `soil.ts#applyLime`, `soil-grading.ts#limeStaleStatus` | source-verified |
| Manure setbacks respected | `src/farmbench/tools/registry/manure.ts#manureToolEntries` (apply_manure validates setback/winter rules, records violation rather than silent accept) | source-verified |
| Fall/wet-N denitrification & mass balance | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention` | source-verified |
| Alfalfa N credit bands (successor crop) | `nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS`, `#cornNitrogenRecommendation` nets alfalfa credit (not applied to alfalfa itself) | source-verified |

## Complete trace

- **Exposed/schema**: fertilizer product id and rate validated by
  `fertilizer.ts#isFertilizerProductId` / `nutrient-timing.ts#fertilizerMaxRateLbPerAc`;
  caller nutrient-analysis labels are rejected at the boundary.
- **Reachable/executed**: work orders bind machine/operator or queue; completion
  handlers write soil pools once per order id (`crop-operations.ts#applyFertilizerWorkOrder`).
- **Effective**: daily uptake is drawn with Liebig `min` sufficiency and capped
  by the actual soil pool, so an early single application cannot bank late demand
  and cannot overdraw; excess N burn is bounded.
- **Observable/recoverable**: sufficiency, stale-lime and nitrate alerts name
  enabling tools; a refused nutrient order leaves state intact.
- **Settlement/NAV**: soil N/P/K feed `scoring.ts#environmentalQualityBreakdown`;
  harvest export is capped by the available pool.
- **Repeatability**: AF-26-01 limits the number of cuts (and therefore removal
  events) in the default path, but the nutrition mechanics per cut are live.
- **Findings**: none specific to nutrition.
