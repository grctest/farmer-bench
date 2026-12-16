# Stage 6 - Stand recovery and yield effect

## What works (source-verified)

- Crust loss reaches yield twice, both real: (a) `crustEmergenceFactor`
  multiplies `physicalQuality` in the agronomy tick, which enters
  `dailyQuality` -> `cumulativeQuality`
  (`src/farmbench/engine/phenology.ts#dailyQualityProduct`), and
  `src/farmbench/engine/yield.ts#biologicalYield` folds the accumulated daily
  quality onto `yieldPotential`; (b) the emergence loss reduces the stand's
  population, and the planting-fitness/population multipliers are part of
  `yield.ts#yieldPotential`.
- Harvest settlement derives biological yield from
  `yieldPotentialPerAcre x cumulativeQuality` (not an incremental
  accumulator), so the crust penalty is reconciled once at harvest
  (`lat.md/crops.md#Yield and harvest`).
- Replant stamps `cumulativeQuality = 0.85` and cuts population factor, so the
  second stand carries an explicit penalty instead of a free reset.
- The field observation publishes an `explain` block
  (`src/farmbench/engine/observe-views.ts#harvestExplainView`) built from the
  same settlement helpers, including yield limiters and quality split.

## Gaps for an agent

- `crustLossPct` is published on the stand, but the explain block's limiter
  list does not name crust as its own limiter; the effect is hidden inside the
  quality product. An agent cannot attribute a lower harvest to crust versus
  other stress channels from the observation alone (Low).
- There is no persisted per-stand crust history beyond the last-loss stamps
  (`crustLastLossDay`, `crustLossCount`), so a mid-season post-mortem is limited.

## Verdict

**Functional and consequential**: the penalty is real, one-settlement, and
carried into harvest. Attribution is the weak point.
