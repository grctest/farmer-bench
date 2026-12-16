# Stage 4 - Sufficiency and pH limits on growth

## What works (source-verified)

- `src/farmbench/engine/soil.ts#nutrientSufficiency` caps at 1 and returns 1 at
  zero demand; `src/farmbench/engine/crop-nutrients.ts` line 261 applies it as
  the Liebig `min` over N/P/K sufficiency, so one deficient nutrient limits
  growth regardless of the others.
- `#phQualityFactor` prices pH (optimal band 1, -0.3 per pH unit outside,
  floored at 0.7) and is consumed in the agronomy quality fold
  (`src/farmbench/engine/agronomy.ts` line 2019), so pH changes yield.
- `src/farmbench/engine/yield.ts#yieldPotential` multiplies the stress factors
  (water, nutrients, heat, frost, lodging, pests) into the pre-stress ceiling,
  and `#biologicalYield` folds cumulative quality onto it at settlement.

## Gaps for an agent

- The sufficiency readout is a ratio of last tick's uptake to demand, not a
  forward projection; by the time it drops the yield product has already
  compounded (Low).
- pH quality is applied in one fold while lime staleness is applied in another
  (harvest grading), so two pH-adjacent penalties exist with no combined view
  (Low; see the soil-class audit).

## Verdict

**Functional**: pools and pH really gate growth through settlement.
