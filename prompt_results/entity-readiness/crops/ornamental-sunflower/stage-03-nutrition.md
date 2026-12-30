# Stage 03 — Nutrition: good and bad

**Stage verdict:** Fully functional.
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify N/P/K uptake over thermal time, nutrient debit at the stem/bunch cut on a
stem/bunch basis, and that the recommendation is not silently replaced by an
oilseed default.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Uptake shape | `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes` has a dedicated `sunflower_flowers` beta pair for N/P/K | source-verified |
| Demand baseline | `#cropUptakeBaseline` → `targetYield 5,400 bunch/ac`, N = 95 lb/ac, P2O5 = 45 lb/ac, K2O = 75 lb/ac | source-verified |
| In-season draw | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (Liebig min, burn factors, organic-matter mineralisation) — called each agronomy tick from `src/farmbench/engine/agronomy.ts` | source-verified |
| Harvest export | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` converts bunches via `flowerBunchesToPounds` (1.2 lb/bunch) and calls `settleCropNutrientsAtHarvest(..., yieldUnit: 'lb')` | source-verified |
| Per-bunch removal | `src/farmbench/engine/nutrient-demand.ts` `NUTRIENT_REMOVALS.sunflower_flowers` uses `yieldUnit: 'bunch'`, N 95/5,400 lb per bunch etc. — never a bushel or test-weight basis | source-verified |
| Recommendation | `src/farmbench/engine/nutrient-recommendations.ts#smallGrainNitrogenRecommendation` returns null for flowers; `cornNitrogenRecommendation` is corn-only; no `50 lb/ac` oilseed default reaches the flower crop | source-verified |
| P/K/lime | `src/farmbench/engine/nutrient-timing.ts#deferredNutrientGuidance`, `soil.ts#acidificationPhDelta`, `soil-grading.ts#limeStaleStatus` (shared) | source-verified |
| Bad practice | Over-application burn factors (`N_BURN_RATIO_TRIGGER`), wet-ground denitrification `dailyDenitrificationLossKgHa`, `nutrientMassBalance` (shared) | source-verified |
| Observation | `get_field_status` exposes soil N/P/K/pH, `waterStressKy`, `nutrientQuality` proxies | source-verified |
| Ledger / NAV | Fertility goes through normal `fertilise_field` ledger posting; harvest export only adjusts soil state | source-verified |
| Invariants | Soil/nutrient invariants on `field.soil` | source-verified |

## Verified reality

- Uptake and harvest removal run on a **bunch** basis for this crop (via
  `flowerBunchesToPounds`), with a dedicated N/P/K demand profile.
- There is no silent oilseed recommendation alias.
- The field read exposes soil N and the water-stress Ky so bad practice
  (over-application / at-bloom N) is visible.

## Notes

- These figures are provisional (`estimate`/`low`); `nutrientCalibrationHooks`
  labels the P/K and MRTN band provisional.
- No finding recorded for this stage.
