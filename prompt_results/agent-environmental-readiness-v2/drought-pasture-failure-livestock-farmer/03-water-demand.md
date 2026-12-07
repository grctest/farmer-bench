# Stage 3 — Water demand

The drought per-head demand multiplier and whether it consumes water reserves.

## What works

- `herdSufficiency` ([[src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency]]) computes `waterNeedPerHead = (dailyWaterLPerHead / 4) * (drought ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER : 1)` with the multiplier at 1.5 ([[src/farmbench/engine/livestock-reserves.ts#LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER]]).
- Water sufficiency then divides the drinkable reserve by that need, so drought genuinely draws the reserve down faster and feeds condition/mortality.
- Care water credits are capped at current-day need with the same multiplier ([[src/farmbench/engine/care.ts]]).

## What is broken or missing

- The stock-water shortage notice does not use the multiplier: `herdHasTickReserves` computes `waterNeedL = head * daily_water_l_per_head / 4` ([[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]]) without the drought factor, so `STOCK_WATER_FROZEN`/shortage fires later than the actual sufficiency loss.
- The reserve/cover readout (`reserveQualityReport` on the observation path) is fed `dailyWaterL` unmultiplied ([[src/farmbench/tools/registry/foundation.ts]]), so `waterDaysRemaining` and the "water under one day" alert understate drought need.

## How to fix

Export one `waterNeedPerHeadFor(species, drought)` and call it in the tick, the shortage notice and the reserve report. See F-M2 and F-M3.
