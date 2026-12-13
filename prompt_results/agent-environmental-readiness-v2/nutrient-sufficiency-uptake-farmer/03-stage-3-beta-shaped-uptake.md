# Stage 3 - Beta-shaped uptake over thermal time

Does stage-shaped demand actually draw from the pools?

**Status: works on the whole-field path; the spatial cell path has a pool-accounting
defect (N-1).**

## Source trace

1. Shapes: `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes` returns the
   per-crop, per-nutrient `(alpha, beta)` pair from `SHAPES`.
2. Interval demand: `#nutrientDemandForGddInterval` normalizes current and next GDD by
   `gddTarget` and returns `totalUptake * (CDF(end) - CDF(start))`, where `CDF` is
   `#cumulativeBetaUptake` (regularized incomplete beta with a Lanczos log-gamma and a
   continued fraction; clamped to 0..1). `#betaUptakePeak` publishes the peak fraction.
3. Application: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` is
   called from `src/farmbench/engine/agronomy.ts` with the elapsed crop GDD. For each
   nutrient it computes the potential, subtracts legume fixation
   (`nutrient-demand.ts#cropNitrogenFixationFraction`, suppressed by soil N), caps
   uptake at the pool, computes sufficiency, and debits the pool through
   `src/farmbench/engine/soil.ts#applyNutrientFlux`.
4. Spatial path: `src/farmbench/engine/spatial/kernels.ts` calls
   `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
   per cell.

## What works

- Demand is genuinely distributed over thermal time, not a flat per-tick rate: a
  single early application cannot satisfy late demand because the interval demand is
  the beta CDF difference.
- The debit is real: `applyNutrientFlux` removes the uptake from `nitrogenKgHa` and
  the nitrate/ammonium split, with a 1e-9 relative tolerance and a hard throw on a
  genuine over-draw.
- P/K sufficiency uses Liebig `min` at the quality level, so one abundant nutrient
  cannot mask another's shortage.

## Defect (N-1)

In `applyCropNutrientUptakeToCell`:

```
const mineralized = nutrient === 'nitrogen' ? Math.max(0, soil.organicMatterPct - 3) * 0.125 : 0;
const available = pool + mineralized;
const uptake = Math.min(soilDemand, available);
```

`mineralized` is added to the available pool for the uptake decision but is never
debited from `activeOrganicNitrogenKgHa` and never added to the mineral pool. Two
consequences:

- Mass balance: the cell gets N it did not have. `applyNutrientFlux` then removes
  `uptake` from the real pool; if `uptake > pool` it throws
  `nutrient nitrogen flux exceeds available soil pool`. A near-empty pool with a
  positive demand and organic matter above 3% is a crash path.
- Divergence: the whole-field path has no such credit, so zoned and whole-field
  results disagree for identical soil.

Exact fix in `findings-and-fixes.md` (N-1).

## Verdict

Stage-shaped uptake is live and consequential. Fix the cell mineralization credit
before trusting zoned fields.
