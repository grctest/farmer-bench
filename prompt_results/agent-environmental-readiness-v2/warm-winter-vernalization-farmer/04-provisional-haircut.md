# Stage 4 — Provisional haircut

Question: does the planting-window winter-survival/vernalization haircut reach yield potential and final grade, or is it published but uncalled?

## What works

- **source-verified** `applyPlantCompletion` folds planting date fitness (from `calibratedPlantingYieldFactor`/`finalPlantingCoverage`) into the persisted planting-fitness product that yield potential reads, so a late or void winter planting is priced.
- **source-verified** `yieldPotential` multiplies soil-class, planting-fitness, seed-quality and population factors; the unsaved winter-survival effect flows through that same product instead of a second multiplier.

## Gaps

- The specifically *vernalization-driven* winter-survival haircut is not separately visible: the agent sees one planting-fitness number whose components are not itemized, so a warm winter that fails vernalization does not produce its own yield haircut beyond the stage clamp and GDD scaling.
- The prompt notes the haircut is "provisional"; there is no `vernalization` tag in the yield explain block.

## Fix

- `src/farmbench/engine/observe-views.ts#harvestExplainView`: add a `vernalization` limiter with its loss share when the stand is unsatisfied at harvest, sourced from `vernalizationProgress`.
