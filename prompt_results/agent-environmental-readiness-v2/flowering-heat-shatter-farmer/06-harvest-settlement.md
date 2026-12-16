# Stage 6 - Harvest settlement

## What works (source-verified)

- Heat loss enters the quality product and stage history; harvest settlement
  derives biological yield from `yieldPotentialPerAcre x cumulativeQuality`
  (`src/farmbench/engine/yield.ts#biologicalYield`,
  `crop-completion-harvest.ts#applyHarvestCompletion`), applies shatter and
  stone/grade dockage, and mints the graded lot with revenue.
- `floweringHotDays` is carried onto the harvest lot record, so the heat event
  is auditable after the fact.
- The harvest explain block reads the same helpers, so the published limiter
  list matches settlement.

## Gaps for an agent

- The heat and shatter losses appear as lot fields but not as separate limiter
  rows with their own loss share in the explain block (Low).
- No seasonal "heat-days at flowering" summary is retained for the year recap
  beyond the lot stamp (Low).

## Verdict

**Functional**: both factors reach harvested bushels and revenue.
