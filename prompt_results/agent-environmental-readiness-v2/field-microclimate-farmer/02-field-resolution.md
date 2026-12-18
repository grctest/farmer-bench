# Stage 2 - Field resolution

Question: does a regional forecast resolve to field-level weather via each
field's location and profile?

## What works (source-verified)

- `src/farmbench/engine/weather.ts#weatherForField` (991-1017) resolves the
  regime-aware regional series through `weatherForRunDay` and then applies
  `fieldWeather` with the supplied profile. `fieldWeather` (895-951) validates
  day/field/day-match, adds a seeded +-1 C per-field temperature offset, and
  applies elevation (+-1.5 C at 0.01 C/m), the frost pocket on `tMinC` and an
  elevation-scaled precipitation factor (clamped 0.5-1.5).
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (107-146) resolves the persisted profile and calls `weatherForField` with it,
  so the agronomy settlement - frost-kill floor, GDD, ET, soil flux, tile
  hazards - is profile-aware.
- `src/farmbench/engine/weather.ts#forecastWeather` (604-688) accepts
  `ForecastFieldOptions` and applies the profile when `fieldId`/`profile` are
  supplied, so a field-resolved forecast is possible.
- `get_field_harvest_outlook` (quotes.ts 1114-1131) resolves the profile across
  a rolling 7-day window with `weatherForField`.

## Gaps for an agent

- **Many live reads still bypass the profile** (Medium - M1, previously M1):
  - harvest-moisture weather days: `src/farmbench/engine/crop-completion.ts`
    lines 667-675 build `weatherDays` with `weatherForRunDay` only, so the
    drydown trajectory uses regional temperature/VPD/rain even though the rate
    comes from the profile;
  - field forecast bands: `src/farmbench/engine/observe-alerts.ts` lines
    2115-2131 (`forecastBandDay`) and `src/farmbench/engine/observe-views.ts`
    lines 3740-3752 pass `fieldId` but no `profile`;
  - pest forecast: `observe-alerts.ts` lines 2144-2154;
  - greenhouse climate: `src/farmbench/engine/greenhouse-climate.ts` lines 237,
    267, 290, 468;
  - water operations: `src/farmbench/engine/water-operations.ts` lines 284,
    490, 588;
  - pumpkin frost alert: `observe-alerts.ts` lines 1567-1571 uses
    `dailyWeather('farmbench', day)`, a fixed seed, not even the run seed
    (Medium - M8);
  - zoned harvest weather:
    `src/farmbench/engine/crop-zone-commit.ts` lines 377 and 415.
  `lat.md/environmental-systems.md` ("Weather, physics and reachability")
  states that `weatherForField` is the single basis for both forecasts and
  settlement; the code does not support that claim.
- **The grid cell path** (Medium - M2, previously M2): the grid's day-level base
  already comes from `weatherForField` (grid-tick.ts 1641-1648), so the
  per-cell delta is the only unprofiled part. With
  `microclimateGridCouplingEnabled` the profile is passed into `cellDelta`
  (grid-tick.ts 1682-1689, 923-939) on top of that base, so frost pocket and
  elevation are applied twice (weather-field.ts 242-245 plus
  `cellWeatherInputs`, 340-343), and the pocket is added to `tMaxC` too, which
  `fieldWeather` never does. The flag has no tool or CLI surface
  (`microclimateGridCouplingEnabledFor`, run-config.ts 352-356).
  `standardCellWeatherFor` (weather-field.ts 372-468) still has no production
  caller (`src/farmbench/validity/authority-map.ts` entry 112), and the
  `standard` branch of `cellWeatherInputs` (321-344) is unreachable because
  grid-tick.ts line 1017 passes no `standard`.
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts` 497-622)
  has no field resolution at all: it reads only `days`. The `weatherOutlook`
  block in field status therefore advertises `enablingTool:
  'get_weather_forecast'` (observe-views.ts 3824) for a read that tool cannot
  reproduce (Medium - M9).

## Verdict

**Functional where `weatherForField` is used, inconsistent elsewhere.** The
single-basis claim in the docs is false today.
