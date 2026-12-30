# Stage 03 — Nutrition: good and bad

**Verdict: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Potato's `nitrogen_reference_lb_ac` is 200 — the highest in the catalog — published by `get_crop_guide` and `get_field_status` (`nitrogenReferenceLbAc`, N target), and used by the nutrient-rate advice | `src/farmbench/catalog/data/crops/potato.json:103`; `src/farmbench/tools/registry/observability.ts:1956,2428,2748`; `src/farmbench/engine/nutrient-recommendations.ts` | source-verified |
| Executed | `fertilise_field` validates the product/rate, applies the label nutrient math and posts to the soil pool; `fertilizerNutrientApplication` converts lb/ac to kg/ha (N retention factors included) | `src/farmbench/engine/crop-operations.ts:573`; `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication:50` | source-verified |
| Executed | Crop uptake is drawn per tick through `applyCropNutrientUptake`; per-crop potato uptake shapes (`nitrogen alpha 2.8 beta 3.2`, P 3.5/2.5, K 3.0/2.5) scale `cumulativeBetaUptake` / `betaUptakePeak` | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake:189`; `src/farmbench/engine/nutrient-demand.ts:63`, `#cumulativeBetaUptake:613`, `#betaUptakePeak:679` | source-verified |
| Effective | N supply ratio drives `nitrogenStressFactor` inside the crop-nutrient cycle (single writer of the N sufficiency channel); P/K use `nutrientSufficiency`; burn factors penalise over-application; harvest export settles through `settleCropNutrientsAtHarvest` | `src/farmbench/engine/crop-nutrients.ts:255-262,328`; `src/farmbench/engine/yield.ts#nitrogenStressFactor:104` | source-verified |
| Effective | Potato's N response is bounded by `potatoExcessNitrogenGradeFactor`: ≥1.5× the 200 lb/ac reference (converted at 1.12085 kg/ha) takes up to an 8% value haircut; N above 1.4× total demand triggers burn factors | `src/farmbench/engine/crop-quality.ts#potatoExcessNitrogenGradeFactor:143`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER` | source-verified |
| Effective | Soil N losses: `dailyDenitrificationLossKgHa` (from saturation/waterlogging) and `nutrientMassBalance` reconcile the pools; available soil pool caps harvest export | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa:911`, `#nutrientMassBalance:1015`; `src/farmbench/engine/crop-nutrients.ts:328` | source-verified |
| Effective | Fall/split N and retention: `nitrogenRetentionForApplication`, `splitNitrogenEfficacyFactor`, `ureaIncorporationEfficacyFactor`; potato N timing stages `['flowering','grain_fill','mature']` and a 250 lb/ac application ceiling | `src/farmbench/engine/fertilizer.ts:30`; `src/farmbench/engine/nutrient-timing.ts:275,452` | source-verified |
| Observable | `get_nutrient_status` / `get_nutrient_rate_advice` / `get_fertilizer_plan` publish N/P/K status, denitrification readout, and the 200 lb/ac reference; soil test and `nutrientMassBalance` feed the status | `src/farmbench/tools/registry/observability.ts:2748,2831`; `src/farmbench/engine/observe-views.ts:667` | source-verified |
| Persisted | Soil N/P/K, `soilNutrientUptakeKgHa`, stand quality and harvest export are persisted; invariants check bounded soil quality | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` | source-verified |

## Trace notes

- "Bad practice" N overload has a live consequence: burn factor + `potatoExcessNitrogenGradeFactor` + delayed maturity moisture uplift (`excessNitrogenHarvestOverlay`). A normal split-N plan stays neutral.
- Denitrification and leaching are live through the soil flux/mass-balance path (not advisory).
- Soil N is consumed by uptake and export without overdrawing: harvest export is capped by the available pool.
- The **reference 200 lb/ac** is a reference/pricing guidance, not a hard rate limit; `nitrogenStressFactor` begins to bite only when the supply ratio falls below 1 (i.e. when soil availability cannot meet thermal demand).

## Relevant findings

- None new. (The advisory-only `waterStressFactor` is a documented non-caller; the live water-stress channel is ET-deficit, see stage 04.)
