# Stage 4 — Sufficiency and pH limits on growth

**Question:** do suboptimal pools or pH really reduce growth and yield? **Verdict: works in the engine; the agent cannot see the limiting factor (perception gap).**

## Design intent
`lat.md/crops.md#Soil` says `waterStress`, `nutrientSufficiency` and `phQualityFactor` convert soil state into growth limits; `lat.md/enterprise-economics.md#Chains and sale paths` says settled value reaches cash.

## What works
- `nutrientQuality = min(sufficiency.N, sufficiency.P, sufficiency.K) × burnFactor × phosphorusBurn × potassiumBurn × nitrogenFruitSetFactor` (`src/farmbench/engine/crop-nutrients.ts:268-286`) implements Liebig-style limitation and burn penalties (thresholds from `spatial-nutrients-spray-health.ts`, shared with the spatial path).
- `phQualityFactor` returns 1 in pH [6,7] and falls to 0.7 at pH 5/8 (`src/farmbench/engine/soil.ts:638-645`). It is applied multiplicatively at the live quality fold: `nutrientQuality: cropNutrients.nutrientQuality * phQualityFactor(cropNutrients.soil.ph)` (`src/farmbench/engine/agronomy.ts:1201-1203`).
- Opening loam pH is 5.8 (`soil.ts:179-184`), so the pH factor is ≈0.94 — the gate is reachable immediately. Synthetic N acidification (`crop-operations.ts:222-228`) and liming (`soil.ts:623-635`) move pH over time.
- Daily quality accumulates into `cumulativeQuality`, and `biologicalYield = potential × cumulativeQuality` at harvest (`src/farmbench/engine/yield.ts:27-33`), so sufficiency/pH reach settled yield and cash.

## What is broken for an AI agent
- The computed sufficiency values and `nutrientQuality` are transient locals in `applyCropNutrientUptake` and are not stored on field/stand state; `buildObservation`/`get_nutrient_status` do not expose them (stage 1). The agent sees only static pool thresholds, so it cannot tell whether growth is currently N-, P-, K- or pH-limited — the exact decision this persona exists to make.
- `nutrientCalibrationHooks` records mechanism/magnitude provenance (`crop-nutrients.ts:56-161`) but is not surfaced through any tool.

## How to fix
1. Persist `nutrientQuality`, per-nutrient sufficiency and `limitingNutrient` on the stand; project into `FieldObservation` and `get_nutrient_status` with an advisory naming `fertilise_field`/`apply_lime` where relevant.
2. Add a seeded counterfactual: raise the limiting nutrient on a low-P field → higher `nutrientQuality`, higher settled yield and NAV; verify the score delta.
