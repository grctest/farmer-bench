# Stage 03 - Nutrition: good and bad

**Stage question.** Is soybean fertility modelled as a legume - 30 lb/ac reference N with a 40 lb/ac legume credit applied only where agronomically correct - and do `fertilizerNutrientApplication`, the beta uptake curve, `applyCropNutrientUptake` and `settleCropNutrientsAtHarvest` really move N/P/K, with `nitrogenStressFactor` falling under low sufficiency, a 70 bu/ac grain export debiting the soil pool, and heavy N / stale lime / fall N on wet ground carrying their documented costs?

**Path reality.** The nutrient engine runs on whole-field stands in the agronomy tick. Zone stands advance without any nutrient uptake or sufficiency channel.

**Verdict: Partially functional.** The whole-field nutrient loop is real and well bounded. Two agronomic rules are incomplete (no N-fixation suppression for soybean, no fixed-N exemption at soybean harvest), and the default zoned path bypasses the nutrient engine entirely.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `fertilise_field` is registered; nutrient helpers are exported. |
| Reachable | Pass | source-verified | Fertilizer work order converts product rate to N/P/K and mutates soil. |
| Executed | Partial | source-verified | Whole-field stands draw and export nutrients; zone stands do not. |
| Effective | Partial | source-verified | Uptake/sufficiency/export live; fixation suppression and legume N accounting are asymmetric. |
| Observable & recoverable | Pass | source-verified | N sufficiency, burn, denitrification and mass balance are published/validated. |
| Settled & durable | Pass | source-verified | Harvest export posts once and is capped by the pool; the credit is a single soil write. |
| Repeatable & economical | Partial | source-verified | Rotation credit persists; seed-cost economics are stage 13. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 30 lb/ac reference N and 40 lb/ac credit are catalog facts | `src/farmbench/catalog/data/crops/soybean.json` (`nitrogen_reference_lb_ac`, `nitrogen_credit_lb_ac`) | source-verified | Confirmed |
| Reference N is consumed by the economics indicator and guide | `src/farmbench/catalog/economics.ts:123-137`; `src/farmbench/tools/registry/observability.ts:1764-1765` | source-verified | Confirmed |
| 40 lb/ac credit is consumed at harvest only for soybean | `src/farmbench/engine/crop-completion-harvest.ts:621-641` | source-verified | Confirmed |
| No automatic credit for a preceding legume at planting | `src/farmbench/engine/nutrient-recommendations.ts:179` (credit already embedded in corn-after-soybean MRTN band) | source-verified | Confirmed |
| Product rate converts to N/P/K | `src/farmbench/engine/fertilizer.ts:50` (`fertilizerNutrientApplication`), called by `src/farmbench/engine/crop-operations.ts:524` | source-verified | Confirmed |
| Uptake is spread over thermal time with the beta curve | `src/farmbench/engine/nutrient-demand.ts:617-750` (`cumulativeBetaUptake`, `betaUptakePeak`, `nutrientDemandForGddInterval`), soybean shapes at `:48-52` | source-verified | Confirmed |
| Soybean gross N uptake baseline is 252 kg/ha at a 60 bu/ac target, with 0.6 fixation | `src/farmbench/engine/nutrient-demand.ts:167-175` | source-verified | Confirmed |
| Uptake draws the soil pool and yields Liebig sufficiency | `src/farmbench/engine/crop-nutrients.ts:192-322` (fixation at `:244-249`, N sufficiency via `nitrogenStressFactor` at `:258-264`) | source-verified | Confirmed |
| `nitrogenStressFactor` falls with the supply ratio | `src/farmbench/engine/yield.ts:102-109` | source-verified | Confirmed |
| Fixation is suppressed by high soil N only for crops flagged `returnsToOrganicPoolAtTermination` | `src/farmbench/engine/nutrient-demand.ts:539-549`; only `cover_mix` sets that flag at `:267` | source-verified | **Gap:** soybean fixation stays a flat 0.6 regardless of applied N |
| Harvest settlement exempts fixed N only for alfalfa | `src/farmbench/engine/crop-nutrients.ts:346-351` | source-verified | **Gap:** soybean pays full N removal while only ~40% of demand came from soil |
| Harvest export is net of in-season uptake and capped by the pool | `src/farmbench/engine/crop-nutrients.ts:358-390` | source-verified | Confirmed |
| Soybean removal coefficients | `src/farmbench/engine/nutrient-demand.ts:296` (`NUTRIENT_REMOVALS`), `:309-313` (0.5 N / 0.8 P2O5 / 1.3 K2O lb/bu) | source-verified | Confirmed |
| Denitrification and mass balance exist | `src/farmbench/engine/soil.ts:891` (`dailyDenitrificationLossKgHa`), `:1001-1015` (`nutrientMassBalance`), flux applied in `updateSoilWithFlux` | source-verified | Confirmed |
| N burn thresholds are shared | `src/farmbench/engine/spatial-nutrients-spray-health.ts` (`N_BURN_RATIO_TRIGGER`), consumed by `crop-nutrients.ts:287-297` | source-verified | Confirmed |
| Soybean N guidance is published | `src/farmbench/engine/nutrient-recommendations.ts:43`, `:130-140` (`soybeanNitrogenGuidance`) | source-verified | Confirmed |
| Zone stands receive no nutrient uptake | `src/farmbench/engine/agronomy.ts:2099-2113` (zone advance input has only weather/GDD) and `src/farmbench/engine/crop-zones.ts:653-693` (`advanceZoneTick` quality defaults to 1) | source-verified | Divergence |

## End-to-end trace

- **Public tool:** `fertilise_field` (field work) and `plant_field`; `get_field_status` publishes the soil and stand nutrient readouts.
- **Schema / registration / availability:** fertilizer orders are work-order entries in the single registry; `availableToolsForState` adds no nutrient prerequisite.
- **Handler:** `applyFertilizerWorkOrder` (`crop-operations.ts`) calls `fertilizerNutrientApplication` (`fertilizer.ts:50`) then `applyNutrients`/`applyNutrientFlux` on the field soil.
- **Engine mutation:** each agronomy tick `applyCropNutrientUptake` (`crop-nutrients.ts:192`) draws N/P/K from the soil and returns sufficiency; soil water flux adds mineralisation and denitrification (`soil.ts:891`); at harvest `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:331`) exports net removal, returns residues, then the legume credit is added (`crop-completion-harvest.ts:621-641`).
- **Scheduler / Night:** `createAgronomySystem` runs uptake; `settleAgronomyCharges` posts burst/weed charges.
- **Observation:** `get_field_status` exposes soil pools, N sufficiency, burn and denitrification readouts (`observability.ts` uses `dailyDenitrificationLossKgHa` at `:2641`).
- **Ledger / NAV:** fertilizer purchase and application post to cash/fertilizer accounts; the soil pool is state, not a ledger balance.
- **Invariants:** `nutrientMassBalance` is checked after flux; `assertStateInvariants` validates soil.

## Source-verified specifics

- Soybean fixation is 60% of potential N uptake, so the crop's soil N demand is 40% of potential. `cropNitrogenFixationFraction('soybean')` returns 0.6 with no soil argument effect because the suppression branch requires `returnsToOrganicPoolAtTermination === true` (`nutrient-demand.ts:539-549`).
- The 40 lb/ac credit (44.834 kg/ha) is added after settlement with the consecutive-soybean guard, so it cannot stack on back-to-back beans.
- Harvest export for soybean is `0.5 lb N/bu` with no fixation deduction; alfalfa is the only crop whose export is scaled by `(1 - fixation)` (`crop-nutrients.ts:346-351`).
- P/K sufficiency is Liebig `min`, not additive (`crop-nutrients.ts:300-305`).
- Denitrification is state-driven from soil water and temperature, not from a caller label.

## Gaps

- **Medium (SBA-04):** heavy N does not suppress soybean nodulation/fixation; the suppression rule is wired only for `cover_mix`.
- **Medium (SBA-04):** soybean harvest exports full N removal despite 60% fixation, while alfalfa is exempt - an asymmetric and agronomically inconsistent legume treatment.
- **High (SBA-01):** zone stands get no nutrient uptake, sufficiency or harvest export at all.
