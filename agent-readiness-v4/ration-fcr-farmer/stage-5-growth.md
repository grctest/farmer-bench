# Stage 5 — Growth (v4)

## Intended behavior

`prompts/49` §3.5 requires growth curves, weight-at-age, feed-for-gain math and body-condition drift to reward efficiency.

## Current state

**Works.** `SPECIES_GROWTH_CURVES`/`weightAtAgeKg` and calibrated `feedForGainKg` drive tick growth (`src/farmbench/engine/livestock-growth.ts:37`, `calibrated-livestock.ts:41-89`, `livestock-tick.ts:726-731,843-863`); `conditionDrift` and BCS helper reads exist (`src/farmbench/engine/livestock-reserves.ts`, `livestock-depth.ts`).

**Broken/missing.** RF-8 still-open: `CAP_WEIGHT_KG` stalls gain at the market cap (`livestock-tick.ts:378-382,938`) and no cumulative `gainPerKgFeed` metric reaches NAV or observation (grep). `speciesStageReport.daysToMarket` still conflicts with calibrated `swine_finish.daysToMarket = 120` (`calibrated-livestock.ts:45`). RF-9 still-open: `CALIBRATED_SPECIES_BY_ID` bridges species keys only inside the tick (`livestock-tick.ts:95-101,975`), so public `weightAtAgeKg('swine_finish', …)` misses. Source-verified, runtime growth probe not re-probed in v4.

## Fix

Add a feed/gain ledger and `gainPerKgFeed`, reconcile `daysToMarket`, and route public helpers through a shared species alias map.

## Verdict

Growth is real but capped and unscored — efficiency changes calendar time, not the outcome metric.
