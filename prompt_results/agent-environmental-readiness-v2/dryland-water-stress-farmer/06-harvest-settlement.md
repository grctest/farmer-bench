# Stage 6 - Harvest settlement

## What works (source-verified)

- The ET deficit factor is one channel of the daily quality product; the
  product accumulates into `cumulativeQuality`, and harvest settlement derives
  biological yield from `yieldPotentialPerAcre x cumulativeQuality`
  (`src/farmbench/engine/yield.ts#biologicalYield`,
  `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`).
- The harvest explain block (`observe-views.ts#harvestExplainView`) is built
  from the same helpers, so the agent-facing limiter list reflects settlement.
- Moisture and grade settlement price the harvested lot; drought-lowered yield
  flows into revenue.

## Gaps for an agent

- The explain block's water limiter is the settled quality channel, not a
  labelled "ET deficit Ky x stage" row; the agent cannot see how much of the
  loss was water vs other channels (Low).
- No seasonal ETa/ETm summary persists on the harvest record (Low).

## Verdict

**Functional**: the stress factor reaches harvested bushels and revenue.
