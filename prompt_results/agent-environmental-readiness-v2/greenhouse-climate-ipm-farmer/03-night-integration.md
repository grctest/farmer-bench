# Stage 3 — Night integration

Question: does the Night pass blend outside relative humidity and allow drift past the 78%
mould threshold?

## What works

- **source-verified** `advanceGreenhouseNight` sets
  `humidity = clamp(30, 98, current + (target − current) × 0.25 + (outsideRH − current) ×
  exchange + (faulted ? 6 : 0))` with exchange 0.35 in vent mode and 0.12 otherwise
  (`greenhouse-climate.ts:477-489`), reading `dailyWeather(seed, clock.day).relativeHumidityPct`
  (`:468`, `:477`).
- **source-verified** `MOLD_HUMIDITY_THRESHOLD` is 78 (`:28`) and `greenhouseDiseaseFactor`
  raises pressure above it by up to 1.0, reduced 0.15 per active beneficial release capped
  at 0.5 (`:209-221`).
- **source-verified** a controller fault adds 6 humidity points and lasts seven days
  (`:35-37`, `:454-465`, `:487`); active release records are pruned every Night
  (`:438-439`, `:510-511`).
- **source-verified** the stored humidity can drift past 78: target humidity can be up to
  95, outside RH up to 98, and a fault adds 6 points, all inside the 30–98 clamp.

## Gaps

- **source-verified (Medium) the outside weather is the raw, regime-blind baseline.**
  `dailyWeather(seed, day)` (`src/farmbench/engine/weather.ts:419-508`) is called without the
  persisted climate regime and without event uplift. The same Night labor pass resolves its
  injury weather through `weatherForStateRead` with `state.climate`
  (`labor-system.ts:816-823`; resolver `weather.ts:2125-2163`), and `fieldWeather`
  (`weather.ts:895-951`, composed by `weatherForField` at `:991-1017`) is never consumed by
  the greenhouse path. A wet, drought or heat year, or a heat dome, therefore leaves the
  house integrating the neutral baseline.
- **source-verified (Medium) the outside-humidity exchange is applied twice.** The Night pass
  already folds outside RH into stored humidity (`greenhouse-climate.ts:484-487`), then
  `greenhouseDiseaseFactorForDay` blends outside RH in again at read and settlement time
  (`:228-248`, used by `:266`).
- **source-verified (Medium) there is no reachable dehumidification lever.** The engine
  supports it through `targetHumidityPct` (`:478`, `:484-486`), but the provider schema hides
  the argument and the tool always passes 70 (`greenhouse.ts:95-96`; see stage 2).
- **source-verified the humidity alert reads stored humidity only**
  (`greenhouse-climate.ts:723`), not the weather-blended value used for disease, so an alert
  and the settlement can disagree in both directions.
- **source-verified when energy is unpaid the humidity still advances**
  (`greenhouse-climate.ts:503-512`): the unpaid notice only suppresses the degree-hour
  integral, not the target pull, the vent exchange or the fault bump.

## Fix

- Resolve outside weather through `weatherForStateRead` (`seed`, `state.climate`,
  `yearIndex`, `day`, events/tick) and optionally `fieldWeather` for the field profile; pass
  the resolved day into `greenhouseDiseaseFactorForDay` instead of calling `dailyWeather`
  inside it.
- Let one authority own the outside-humidity exchange: either integrate outside RH into
  stored humidity or blend it at read time, not both.
- Expose `targetHumidityPct` (stage 2 fix) so vent/heat/closed plus a humidity target is a
  usable control set.
- Gate the humidity advance on `energy.paid`, or accrue the unpaid bill through
  `payOrAccrue` (`src/farmbench/engine/ledger.ts:373`).
- Base the humidity alert on the same effective humidity the settlement uses.
