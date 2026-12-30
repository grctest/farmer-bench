# Stage 3 — Nutrition: good and bad

Verdict: **Partially functional (source-verified).**

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `fertilise_field`, `soil_test`, `get_field_status`, `get_nutrient_plan` |
| Reachable | PASS | requires seed/fert inventory and a work order; lime/synthetic N paths public |
| Executed | PASS | `crop-nutrients.ts#applyCropNutrientUptake` runs each tick (`agronomy.ts`); `settleCropNutrientsAtHarvest` runs at harvest (`crop-completion-harvest.ts`) |
| Effective | PASS | N/P/K move in soil; `nitrogenStressFactor` falls with sufficiency; `nitrogenFruitSetFactor` (pumpkin/dry bean) penalises over-supply >1.25×; `dailyDenitrificationLossKgHa` and `nutrientMassBalance` reconcile pools |
| Observable | PASS | field status reports N/P/K, pH, nutrient stress, uptake and labile pools |
| Settled | PASS | harvest export capped by available pool; soil mass balance invariant |
| Repeatable | PASS | soil N persists across years; autumn/winter losses continue |

## Complete trace

- Uptake: `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` + `SHAPES.pumpkin` (alpha/beta per nutrient) + `UPTAKE_BASELINES.pumpkin` (`targetYield: 25 t/ac`, 196/84/336 kg/ha) → `cropNutrientYieldScale` scales by `yieldPotentialPerAcre / 50,000 lb`, so a 25,000 lb/ac ceiling resolves to ≈98 kg N/ha ≈ 88 lb/ac, broadly consistent with the 100 lb/ac catalog reference. `cropPotentialNutrientUptakeKgHa` feeds `applyCropNutrientUptake` (`agronomy.ts`) and `settleCropNutrientsAtHarvest` (`crop-nutrients.ts`).
- Sufficiency: `soil.ts#nutrientSufficiency` → `nitrogenStressFactor` in the daily quality product.
- Fruit-set coupling: `crop-nutrients.ts#nitrogenFruitSetFactor` returns ≤1 above 1.25× soil-N/demand ratio for `pumpkin`; declared with the pollination effect in the field explain block.
- Lime: `soil.ts#acidificationPhDelta` (synthetic-N drift, capped, 4.5 floor); `soil-grading.ts#limeStaleStatus` (1,095 d multi-season default, 547 d within-horizon) drags `soilGradingQualityFactor` and `limeStalenessYieldFactor` (3%), cleared by a retest.
- Losses: `dailyNitrogenMineralizationKgHa`, `dailyDenitrificationLossKgHa`, `phosphorusPotassiumRunoffKgHa`, `erosionLossKgHaPerYear`, `nutrientMassBalance`.
- No automatic N credit: `pumpkin.json nitrogen_credit_lb_ac: null`; `cropNitrogenFixationFraction` is 0 for all but alfalfa.
- Manure setbacks: `water-rights.ts#fieldWaterSetbackCheck` (wellhead, stream) and `soil.ts` application constraints.
- Specialty stewardship: see M-05 — the `fresh_pumpkin` documents are self-declared.

## Outstanding

- Manure application timing/rate gate exists in the generic application constraints; no pumpkin-specific setback readout was verified end-to-end statically.
