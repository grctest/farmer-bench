# Stage 5 - Consequence

Does `compactionYieldFactor` and the cell infiltration modifier reach final yield and cash, with
the same persisted value used by every reader?

## Public surface

- `src/farmbench/engine/soil-grading.ts#compactionYieldFactor`,
  `#soilGradingQualityFactor`.
- Readers: `src/farmbench/engine/crop-completion-harvest.ts` (settlement value factor),
  `src/farmbench/engine/observe-views.ts#harvestExplainView`,
  `src/farmbench/engine/agronomy.ts` (growth quality product),
  `src/farmbench/engine/spatial/grid-tick.ts` and `spatial/kernels.ts` (infiltration).
- Scoring: `compaction` is part of the environmental quality lens
  (`runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES`, `compaction_stone`).

## What the design docs promise

`lat.md/crops.md#Yield and harvest`: compaction is one of the yield multipliers.
`lat.md/spatial-internals.md#Cell kernels`: per-cell infiltration and compaction modifiers.
`lat.md/scoring.md`: environmental quality reaches NAV.

## Source trace

- `compactionYieldFactor(compaction) = max(0.75, 1 - clamp(compaction) × 0.6)`.
- `soilGradingQualityFactor` folds `compactionYieldFactor(compaction + wetUplift)`,
  `deepCompaction`, `rootingDepthCm`, stone and lime; harvest settlement multiplies it into
  `settledValueFactor` (lot value and cash), and the explain block publishes it as a limiter.
- The agronomy growth quality product includes `(1 - 0.2 × compaction)`.
- The grid tick mirrors `field.compaction` into `layers.compaction01`, and `waterCellTick`
  reduces infiltration by `(1 - 0.5 × compaction01)`; grid quality reaches harvest via
  `gridQualityFactorFor`.
- The `compaction_stone` environmental lens patches compaction 0 vs 0.9 (and stone 0 vs 3) and
  prices a NAV delta.

## What works

- The same persisted `field.compaction` is read by every reader - harvest settlement, the
  explain view, the growth product and the grid kernel - so the earlier "divergent yield-factor
  reader" is resolved.
- Compaction genuinely changes the harvest value factor, hence cash, and the agent can see it as a limiter.
- The spatial kernel gives compaction a real hydrological consequence in grid-enabled runs.

## What is broken or missing for an AI agent

1. **Compaction does not degrade trafficability (Medium).** `soilTrafficabilityReason` uses
   PAW/WFPS only; a heavily compacted field is no harder to drive on, contrary to the lens's
   "degrades infiltration, trafficability and yield".
2. **Compaction does not reduce infiltration in the scalar field-water path (Medium).**
   `updateSoilWithFlux` uses texture-based infiltration capacity; only the optional grid raster
   applies the compaction penalty, and the scalar path is what feeds trafficability, field
   moisture and the work windows.
3. **The yield factor floors early (Low).** `compactionYieldFactor` is flat at 0.75 for any
   compaction >= 0.42, so piling on more compaction (up to 1.0) has zero marginal cost.
4. **The paired lens is not compaction-only (Low).** `compaction_stone` changes compaction and
   stone load together, and the paired environmental lenses
   (`PAIRED_ENVIRONMENTAL_LENSES`) contain no compaction entry, so a clean compaction
   counterfactual does not exist (the prompt's "no paired lens" is partly stale).

## How to fix

- Feed compaction into `soilTrafficabilityReason` (e.g. lower the WFPS/PAW allowance as compaction rises).
- Use a compaction-adjusted infiltration capacity in `updateSoilWithFlux`.
- Extend the yield curve (or cap compaction lower) so the last 0.6 of compaction is priced.
- Add a compaction-only paired lens.
