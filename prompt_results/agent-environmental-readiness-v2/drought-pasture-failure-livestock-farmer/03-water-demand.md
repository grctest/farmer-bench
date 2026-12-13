# Stage 3 - Water demand

The drought per-head demand multiplier and whether it consumes water reserves.

## What works

- `livestock-tick-helpers.ts#herdSufficiency` computes
  `waterNeedPerHead = (dailyWaterLPerHead / 4) * (drought ? 1.5 : 1)` from
  `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` (`livestock-tick-helpers.ts:329-331`).
- That need is the per-tick draw passed to `updateLivestock`
  (`livestock-tick.ts:1619`), and `livestock.ts#updateLivestock` really consumes
  it: `newWater = max(0, waterReserveL - waterLPerHead * head + 30)`
  (`livestock.ts:173`). Drought therefore drains reserves 1.5x faster, and
  `waterSufficiency` falls when the reserve cannot cover it.
- Water shortfall feeds condition drift (up to -0.35,
  `livestock-reserves.ts:164-167`), production and `dailyMortality`.

## What is broken or missing

1. **The reserve-cover readout ignores the multiplier.**
   `reserveQualityReport` (`livestock-reserves.ts:296-350`) takes no drought
   input, and the observation's `RESERVE_REPORT_INPUT`
   (`observe-alerts.ts:2642-2646`) passes only base daily water. Published
   `waterDaysRemaining` is therefore 1.5x optimistic during drought. Severity:
   Medium.
2. **The water-availability notice never mentions drought.**
   `waterAvailabilityForHerd`'s `WATER_AVAILABILITY_LOW` message
   (`livestock-tick-helpers.ts:217-229`) reports the drinkable share only. An
   agent sees a mortality event with no matching "drought demand" alert.
3. **The free 30 L/day floor.** `updateLivestock` adds 30 L per herd per tick
   after consumption (`livestock.ts:173`), so a herd never truly empties its
   reserve; the floor is undocumented at the tool surface.
4. **`get_herd_status` reports reserve days on base need.**
   `foundation.ts:363-372` calls `reserveQualityReport` with the daily catalog
   need, not the drought-scaled need.

## Fixes

- Thread the drought flag into `reserveQualityReport` and the alert inputs,
  publish `waterNeedPerHead` and `droughtWaterMultiplier`, and use them for
  days-remaining.
- Add a drought-specific shortfall alert naming `manage_livestock`
  (`waterAction: fill`) or the trough heater when frozen.
- Publish the 30 L/day floor as an explicit constant or remove it.
