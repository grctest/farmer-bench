# 03 — Nutrition: good and bad

**Scope:** 150 lb/ac N reference, P/K, lime, uptake curves, harvest export, over-application and denitrification, manure/IP stewardship.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified` + `committed-artifact`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `fertilise_field` / nutrient tools exposed | pass | source-verified |
| Exposed | `nitrogen_reference_lb_ac = 150` for `corn_early` | pass (`corn_early.json`); `corn` is 148 | committed-artifact |
| Effective | Uptake shapes route `corn_early` to the corn beta curve | pass — explicit `corn_early: SHARED_CORN_SHAPES` (`nutrient-demand.ts:47`) | source-verified |
| Effective | `cumulativeBetaUptake`/`betaUptakePeak` drive uptake | pass (`nutrient-demand.ts:613,679`) | source-verified |
| Effective | `applyCropNutrientUptake` moves N/P/K during growth | pass (`crop-nutrients.ts:189`) | source-verified |
| Effective | `settleCropNutrientsAtHarvest` debits/removes at harvest | pass (`crop-nutrients.ts:328`) | source-verified |
| Effective | Removal per bushel | `corn_early` shares corn: 0.9 lb N, 0.4 P2O5, 0.3 K2O /bu (`NUTRIENT_REMOVALS`) | source-verified |
| Effective | 195 bu/ac ceiling does not shrink the 150 lb/ac reference | pass — reference is catalog metadata, independent of ceiling | source-verified |
| Effective | `nitrogenStressFactor` falls when sufficiency is low | pass (`yield.ts`) | source-verified |
| Effective | Over-N burn / VT gating | pass — `nitrogenFruitSetFactor` gates corn/corn_early at VT_R1 (`crop-nutrients.ts:108`) | source-verified |
| Effective | Lime pH correction + staleness | pass — `applyLimeWorkOrder`, `limeStaleStatus`, `limeStalenessYieldFactor` | source-verified |
| Effective | Denitrification / leaching | pass — `dailyDenitrificationLossKgHa`, `nutrientMassBalance` | source-verified |
| Observable | N/P/K status & recommendations published | pass via `get_field_status` nutrient reads | source-verified |

## End-to-end trace

1. **Application:** `fertilise_field` creates a work order; completion calls `fertilizerNutrientApplication` and `applyFieldOperationCompletion`, which adjust soil pools and pH (via `acidificationPhDelta`).
2. **Uptake:** the agronomy pass calls `applyCropNutrientUptake`, which reads `cropUptakeShapes`/`cropUptakeBaseline` for `corn_early` (shared corn shapes and baseline), takes a Liebig minimum and applies burn factors.
3. **Stress:** `nitrogenStressFactor` derives from sufficiency and enters the yield-quality channel; VT gating uses `waterStressCropIdFor('corn_early') = 'corn'`.
4. **Export:** `settleCropNutrientsAtHarvest` removes `NUTRIENT_REMOVALS.corn_early` per bushel, capped by the soil pool and reconciled through `nutrientMassBalance`.
5. **Loss:** `dailyDenitrificationLossKgHa` and runoff/leaching reduce the pool on wet/warm days; lime staleness applies a yield drag through `limeStalenessYieldFactor`.

## Stage verdict

**Functional (source-verified).** `corn_early` inherits the corn uptake curve, removal coefficients and VT gating correctly, and the 150 lb/ac reference is independent of the 195 bu/ac ceiling. No runtime probe was performed.
