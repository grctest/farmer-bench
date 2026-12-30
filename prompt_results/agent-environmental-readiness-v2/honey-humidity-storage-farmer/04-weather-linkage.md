# 04 — Weather linkage

## Scope

`relativeHumidityForDay`; does actual daily weather drive storage temperature and humidity, or are storage climate values caller defaults?

## What is exposed today

- `relativeHumidityForDay` ([weather.ts:558](../../../src/farmbench/engine/weather.ts)) computes a bounded (30–98 %) daily mean RH from day tMin/tMax and precipitation plus a seeded `weather.humidity` anomaly. `dailyWeather` embeds it at `relativeHumidityPct` ([weather.ts:534](../../../src/farmbench/engine/weather.ts)); regime and heat-dome paths recompute it when their temp/precip changes ([weather.ts:2063](../../../src/farmbench/engine/weather.ts), [weather.ts:2190](../../../src/farmbench/engine/weather.ts)).
- `createApiarySystem` ([bees.ts:1169](../../../src/farmbench/engine/bees.ts)) resolves `wx = weatherForRunDay({ seed, climate, yearIndex, day })` and passes it into `settleApiaryWinterAndStorage`.
- `settleApiaryWinterAndStorage` ([bees-winter-storage.ts:105](../../../src/farmbench/engine/bees-winter-storage.ts)) passes `ambientHumidityPct = wx.relativeHumidityPct ?? 55` and `ambientTempC = wx.tMaxC` into `advanceHoneyStorage`.
- `advanceHoneyStorage` averages ambient humidity across storage days and moves stored temperature toward `honeyStorageTempC(wx.tMaxC)` on the Night tick (`advanceDay: night && honeyPresent`).

## What works

- The weather → stored-honey chain is live and not caller-default. The runtime seed-1 probe after one `advance_one_day` showed the hive entry moving from `storageTempC: 15 / storageHumidityPct: 55 / storageDays: 0` to `storageTempC: 11.8 / storageHumidityPct: 83 / storageDays: 1`, matching day-1 ambient conditions (day 2 `tMax 10.5`, RH 63.6 for the next day; storage had averaged the day-1 RH of 83 %).
- Storage days only advance while honey is present, so empty months do not age future honey (`honeyPresent` guard, [bees-winter-storage.ts:108](../../../src/farmbench/engine/bees-winter-storage.ts)).
- `relativeHumidityForDay` is used consistently by `dailyWeather`, climate-regime re-application and the heat-dome path, so read paths and settlement share the same RH generator.
- The 365-day model probe (seed 1) drove stored humidity to a 66–73 % band and stored temperature 15.9–21.3 °C, showing the weather data reaches the storage state rather than remaining at constants.

## What is broken or missing for an agent

1. **Heat-dome events are not threaded into apiary storage.** `createApiarySystem` calls `weatherForRunDay` without `events`/`tick` ([bees.ts:1169](../../../src/farmbench/engine/bees.ts)), so `activeHeatDomeUpliftC` is never applied to the `wx` used for honey storage. A heat-domed day's `relativeHumidityPct`/`tMaxC` in the apiary tick can differ from the settlement weather read. (Climate-regime deltas are applied because `state.climate` is passed.)
2. **Spatial microclimate is not used.** Storage uses the regional daily weather, not the colony's field microclimate ([lat.md/weather.md](../../../lat.md/weather.md) describes per-field weather). That is acceptable for a farm-level store but means a field-adjacent apiary's local humidity/frost is ignored.
3. **Observed storage climate is not forecastable.** The agent sees only the current persisted values; there is no forecast link from `weatherOutlook`/`forecastOutlook` to projected storage loss, so "wait for a dry day" cannot be evaluated from the apiary desk.
4. **The storage humidity average never decays.** `advanceHoneyStorage` accumulates a lifetime running average of ambient RH keyed to `storageDays` (capped at 365). After a humid spring, a later dry spell barely moves the stored humidity; agents may misread a dry day as "storage is now dry". This is a realism/readability gap rather than a wiring break.

## Fixes

- Pass persisted hazard records and the tick into the apiary `weatherForRunDay` call (`events: state.events, tick: completedClock.ticks`), matching the settlement path, so heat-dome uplift drives honey storage too.
- If per-field storage matters, resolve the colony seam's field weather via `weatherForField`; otherwise document that storage uses regional weather.
- Expose the current iteration of the storage climate model as an explanatory note in `get_apiary_quality` (or a `storageForecast` field) so an agent knows whether the value is a daily value or a running average.
- Add a regression test that runs a warm humid day and a cold snap through the apiary tick and asserts `storageHumidityPct`/`storageTempC`/`storageDays` track the `dailyWeather` values.

## Evidence

- `source-verified`: `relativeHumidityForDay`, `dailyWeather`, `weatherForRunDay`, `createApiarySystem`, `settleApiaryWinterAndStorage`, `advanceHoneyStorage`.
- `runtime-probed` (seed 1): one-night storage movement from weather; a model-level 365-day run of the exact `advanceHoneyStorage` chain with `dailyWeather` (no caller climate).
- Lat reference: [lat.md/weather.md](../../../lat.md/weather.md) ("Daily weather", "Forecasts").

