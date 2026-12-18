# Stage 2 — Weather humidity

Question: does humidity actually vary with daily weather?

## What works

- **source-verified** `relativeHumidityForDay(seed, day, {tMinC, tMaxC, precipMm})`
  (`weather.ts:517-548`) is a deterministic function of the day's temperature range, mean
  temperature, rain and a seeded `humidity` anomaly, bounded 30..98. `dailyWeather` carries it
  (`weather.ts:419-508`, RH at `:493-497`).
- **source-verified** `validateDailyWeather` calls `validateRelativeHumidityPct`
  (`weather.ts:557-560`, `:550-555`), so out-of-range RH cannot enter a generated day.
- **source-verified** the regime-aware resolver `weatherForStateRead` (`weather.ts:2125-2163`)
  recomputes RH after regime temperature/precipitation shifts (`applyClimateRegime` `:1388-1455`,
  `applyClimateRegimeState` `:1954-1990`) and heat-dome uplift (`:2098-2121`), and `storageWeather`
  uses `weatherForRunDay` for aeration (`storage.ts:408-434`).

## Gaps

- **source-verified (Medium, AHA-09)** `get_storage_status` bypasses the regime-aware resolver
  (`observability.ts:254-270`) while the observation and the aeration tool use it. The tool also
  publishes no `airSource`, so an agent cannot tell a regime-adjusted EMC from a normal-day one.
- **source-verified (Low, AHA-06)** aeration air is one daily-mean temperature and one daily-mean RH
  (`storage-logistics.ts:282-316`); `DailyWeather` has no hourly or evening window
  (`weather.ts:104-120`). The prompt's moisture advisory (`prompt.ts:659`) is not phase-gated, and the
  evening block (`prompt.ts:639-642`) talks about Night drying rules, not aeration timing, so the
  "evening moisture hint resolved" claim is only partially supported.
- **source-verified (Medium, AHA-11)** `storageWeather` swallows every resolution error
  (`storage.ts:409-434`) and aeration proceeds on 20 °C / 65% with only `airSource: 'default'` in the
  result (`storage-logistics.ts:282-316`, `storage.ts:1743`); there is no refusal or actionable
  warning. `get_storage_status` silently uses 20 °C / 65% too and does not even label the source.
- **source-verified (Medium, AHA-12)** the humidity formula is labelled provisional ("pending M13-10
  review", `weather.ts:510-516`) and neither it nor the aeration exchange rate appears in
  `CALIBRATED_MACHINERY` (`calibrated-livestock.ts:663-673`) or `PROVISIONAL_REGISTER`
  (`catalog/provisional.ts`).
- **source-verified (Low, AHA-13)** the engine helper's own RH default is 50%
  (`drying.ts:2183`), while the published neutral is `NEUTRAL_RELATIVE_HUMIDITY_PCT` = 65
  (`weather.ts:138`) and `NEUTRAL_STORAGE_HUMIDITY_PCT` = 65 (`storage-logistics.ts:12`).
- **source-verified (Medium, AHA-09 note)** `storageWeather` and `buildObservationContext` call the
  weather resolver without the persisted hazard `events`/`tick`, so an active heat dome is not
  reflected in the air shown or used for aeration, while field agronomy does pass `state.events`
  (`agronomy.ts:1272`). The omission is consistent between observation and aeration but not with
  the rest of the simulation.

## Fix

- Use `weatherForStateRead` in every storage read and publish `airSource`/`equilibriumSource`.
- Refuse or clearly warn when air resolves to `default`; never let an invented 65% RH drive a fan.
- Add an aeration window (at least a morning/evening split) or use night `tMinC` for fan decisions.
- Unify the neutral RH constant, register the humidity model as provisional, and pass hazard
  events where the rest of the simulation does.
