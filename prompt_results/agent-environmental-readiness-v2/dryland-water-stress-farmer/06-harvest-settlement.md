# Stage 6 - Harvest settlement

Re-audit against the current tree. Evidence **source-verified**; no runtime
probe or season run was executed.

## What works (source-verified)

- On the whole-field path the ET-deficit factor is one channel of the daily
  quality product; the product accumulates into `cumulativeQuality`
  (`src/farmbench/engine/phenology.ts` ~782-827), and harvest settlement
  derives biological yield from
  `yieldPotentialPerAcre x cumulativeQuality`
  (`src/farmbench/engine/crop-completion-harvest.ts` ~676-688) before
  `harvestedYield` (~824-834).
- The harvest explain block (`src/farmbench/engine/observe-views.ts#harvestExplainView`
  ~2970-3327) is built from the same helpers, so its limiter list reflects
  settlement.
- Moisture and grade settlement price the harvested lot; drought-lowered yield
  flows into revenue on that path.

## Gaps for an agent

- **Zoned settlement bypasses the water channel.** The default harvest is
  per zone (`src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`,
  called at ~1062-1076), and zone stands carry `waterQuality: 1`
  (`src/farmbench/engine/crop-zones.ts#advanceZoneTick` ~800-820). In the
  canonical zoned opening, drought therefore does not reduce harvested yield
  through the ET channel (Critical, **C1**).
- The explain block's water limiter is the aggregate `stand-quality` row, not a
  labelled "ET deficit x stage" row; the agent cannot attribute loss to water
  vs other channels (Low, **L2**).
- No seasonal ETa/ETm summary persists on the harvest record or the stand
  (Low, **L1**).
- `etDeficitFactor` is read at harvest only by the flower quality overlay
  (`src/farmbench/engine/crop-quality.ts` ~920-931); grain settlement never
  sees it directly.

## Verdict

**Functional only for whole-field stands.** The stress factor reaches
harvested bushels and revenue there, but the default zoned harvest settles
stands that never received it.
