# Stage 5 — Harvest export and profit

Does a fixed-seed 365-day year make nutrient physiology consequential?

## What is supposed to happen

`lat.md/crops.md` → "Yield and harvest" and "Nutrients and fertilizer":
sufficiency caps the harvested yield through the quality product; harvest
exports nutrients back out of the pool (bounded by what is available); revenue
settles at the engine quote. A nutrient-aware year should beat a
nutrient-blind one.

## What the code does

- `src/farmbench/engine/yield.ts#yieldPotential` multiplies catalog max yield ×
  soil-class × planting fitness × seed quality × population. It carries **no**
  nutrient term.
- `biologicalYield(potential, dailyQualityProduct)` applies the accumulated
  quality product, which is where nutrient and pH sufficiency actually enter.
- `harvestedYield(...)` applies harvest efficiency, delay spoilage, and the
  continuous-corn factor (`continuousCornFactorForHistory`).
- `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` computes
  removal, subtracts fixation, exports only the excess over what was taken up,
  caps the export at the remaining pool, and returns the rest to the soil /
  active-organic pool.
- Sale then runs through `src/farmbench/engine/markets.ts#spotQuoteForLot` /
  `sellSpotLot` (`lat.md/enterprise-economics.md` → "Engine-authoritative
  settlement").

## What works

- Sufficiency is consequential because it rides `cumulativeQuality`, which
  multiplies harvested yield. A season of low sufficiency produces a
  proportionally smaller lot.
- Harvest export is pool-bounded (`Math.min(extraExport, soil pool)`), so a
  higher realized yield cannot overdraw the pool (crops.md states this
  explicitly).
- Export/returned split is coherent: unused uptake returns to the
  active-organic/mineral pools rather than vanishing.

## Gaps for an AI agent

- **Profit is a yield proxy in the physiology lens.** Because `yieldPotential`
  has no nutrient term, the only nutrient lever is the daily quality product.
  If other stress channels (water, heat, pest) already push quality near zero,
  additional nutrient investment has almost no marginal return and the agent
  cannot see that saturation from the profile read (finding N-06).
- The harvest nutrient settlement is not surfaced back to the agent as an
  exported/returned balance, so the agent cannot learn the pool trajectory that
  would inform next year's rate.

## Fix direction

- Publish `exportedKgHa` / `returnedKgHa` in the harvest result and field status.
- Consider an explicit nutrient-limited yield term in `yieldPotential` (or
  document that quality is the single channel) so the physiology edge is legible.
