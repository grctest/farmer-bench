# Stage 7 - Profit

Does a fixed-seed 365-day year reward synchronising sensitive stages with light and
thermal time through yield, or is day length cosmetic?

**Status: not closable in-year for the light-sensitive crop; day-neutral crops are paced
by temperature only.**

## Source trace

- Yield: harvest uses `yieldPotentialPerAcre x cumulativeQuality`
  (`lat.md/crops.md#Yield and harvest`); `cumulativeQuality` includes the thermal and
  stage-driven channels from `phenology.ts#dailyQualityProduct`.
- Timing losses: `src/farmbench/engine/timing-curves.ts#floweringHeatFactor`,
  `#frostKillFactor`, `#shatterLossFactor`, `#calibratedPlantingYieldFactor` price
  planting and stage timing.
- Cost: planting, field work and harvest orders post ledger entries; a stand that never
  matures never returns a harvest lot.
- Season driver: `farmbench run --driver scripted_farm_year` with the published
  `docs/reference/scripted-year-baseline.json`. Not run here.

## What works

- Where a crop matures in-year (spring-planted day-neutral crops), stage timing changes
  quality and yield, so a better calendar should pay.
- For day-neutral crops, however, solar radiation does not enter GDD (L-2), so the
  "light" half of the edge reduces to temperature and day length is not used at all.

## What cannot be claimed here

- The winter-wheat cycle cannot complete in 365 days (L-1): plant in fall, harvest next
  July. An agent following the light-paced persona with winter wheat ends the year with
  an immature stand, sunk cost and no revenue.
- No measured profit delta between light-aware and light-blind play exists; the
  scripted driver is a regression driver, not an AI evaluation, and no runtime probe is
  allowed in this rerun.

## Verdict

The thermal half of the edge is real for in-year crops. The light half cannot be monetized until L-1 and L-2 are fixed.
