# Stage 5 - Pollination overlap

`pollinationForageWeather` - does bad forage weather reduce pollination
efficacy on active contracts?

## What works

- The live path is real: `canonicalPollinationFactor`
  (`agronomy-field-weather.ts:8-28`) calls `forageWeatherFactor` then
  `pollinationFactor`, and it is shared by the flowering-stage tick and harvest
  completion (`lat.md/weather.md#Field weather`), so hives produce a realized
  pollination factor that reaches yield settlement.
- `pollinationFactor` (`bees.ts:700-729`) combines hive coverage and forage
  weather with crop sensitivity, and pollination contracts reserve colonies
  (`activePollinationContractColonyIds`, `isColonyReservedForPollination`).

## What is broken or missing

1. **`pollinationForageWeather` is a dead helper.** `agronomy.ts:424` (via
   `resolvePollinationForageWeather` at `381`) has no production caller - only
   tests import it. The live path is `canonicalPollinationFactor`, so the
   published surface advertises a weather-to-pollination path that is not
   wired. Severity: Low (F32-05).
2. **Harvest pollination reads non-regime, non-field weather.**
   `crop-completion-harvest.ts:1189` calls raw
   `dailyWeather(seed ?? 'farmbench', completedClock.day)` and feeds it to
   `canonicalPollinationFactor` (`1195-1213`), while the apiary system uses
   `weatherForRunDay` with the climate regime and agronomy uses field weather.
   Under drought/heat/wet regimes the same hive gets different forage weather at
   harvest than during the season. Severity: Medium (F32-03).
3. **Two weather models** (stage 3) mean a contract can pay near-full
   pollination on a day the apiary records no flight.

## Fixes

- Delete both helpers, or route `canonicalPollinationFactor` through
  `resolvePollinationForageWeather` so the published helper is the authority.
- At the harvest call site use `weatherForRunDay` with `state.climate` and the
  year index, or the field's settled local weather.
- Unify the flightability model.
