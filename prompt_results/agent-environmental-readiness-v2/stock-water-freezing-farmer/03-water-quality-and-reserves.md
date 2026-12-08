# Stage 3 — Water quality and reserves

`reserveQualityReport`, thirst tiers and freeze-driven mortality.

## What works

- `reserveQualityReport` ([[src/farmbench/engine/livestock-reserves.ts#reserveQualityReport]]) rolls feed quality, frozen share, usable litres, cover days and alerts from the freeze model - but it discounts frozen water by 0.9, so its shares do not exactly match the ones that drive mortality (see below).
- Thirst tiers are explicit: `thirstTierForShare` with `THIRST_SEVERE_SHARE = 0.5` yields `ok`/`thirsty`/`parched`, rolled up per cohort by `rollupCohortsHungerThirst` ([[src/farmbench/engine/livestock-reserves.ts#rollupCohortsHungerThirst]]).
- Water shortfall is consequential: `conditionDrift` subtracts up to 0.35 for a water shortfall, and `dailyMortality` adds `(1 - water) * 0.035` plus condition and thermal terms ([[src/farmbench/engine/livestock-reserves.ts#dailyMortality]]).
- Drought raises need via `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER = 1.5`, and reserve credits are capped at current-day need.

## What is broken or missing

- The agent-facing reserve report is computed with a default `tMinC` of 10 on the observation path, so freeze-driven thirst and the "water frozen" alert never appear until an unrelated weather-aware caller runs. The agent cannot see the thirst tier rising from ice.
- `reserveQualityReport` discounts frozen water by 0.9 rather than fully, so its `waterDaysRemaining` overstates real cover on a hard freeze.

## How to fix

Pass the real `tMinC` into `RESERVE_REPORT_INPUT`; use the shared `drinkableWaterShare`; surface `worstThirst` and `thirstyHeads` in the observation next to the frozen fraction. See findings F-H2 and F-M2.
