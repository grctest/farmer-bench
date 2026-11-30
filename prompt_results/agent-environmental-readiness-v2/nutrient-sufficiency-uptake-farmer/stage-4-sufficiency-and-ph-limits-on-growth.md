# Stage 4 — Sufficiency and pH limits on growth

## What the agent needs

Suboptimal pools or pH must actually reduce daily quality and realized yield, with a single authority so the agent can attribute a loss.

## What works

- `applyCropNutrientUptake` returns Liebig `min(N,P,K)` × `phQualityFactor` (and burn factors) as `nutrientQuality` (`src/farmbench/engine/crop-nutrients.ts:303-319`); `phQualityFactor` is a real 0.7 floor at pH 4/8. [source-verified] [runtime-probed]
- `nitrogenStressFactor` is the single writer for the N sufficiency channel (`:263-269`), avoiding a double multiply downstream. [source-verified]
- Agronomy folds `nutrientQuality` into the daily quality product that `biologicalYield` (`src/farmbench/engine/yield.ts:28-33`) multiplies into potential, so sufficiency is consequential at settlement even though `yieldPotential` itself does not take a sufficiency argument. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Nutrients and fertilizer`, `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/nutrient-herd-detail.md#Uptake shapes`. [source-verified]

## What is broken or missing

- No new break in the physiology gate this pass. The remaining issue is perception, not mechanics: the `get_nutrient_status` `sufficiency` strings disagree with the published `profile` (N-04, stage 1). [source-verified]

## How to fix

Keep the single-writer Liebig gate; make the observation string derived from `nutrientQuality`/`phQuality` so the agent sees the same number the growth path applies.

## Renewal (current source)

Stage is fully functional: `nitrogenStressFactor` remains the single N-sufficiency writer (`crop-nutrients.ts:263-269`), Liebig min × `phQualityFactor` gates daily quality, and `observability.ts:2401` publishes sufficiency bands from the same `nutrientQuality`/`phQuality` inputs. No current-source finding remains.
