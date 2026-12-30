# Stage 1 — Orientation

## Scope

`get_climate`, `get_field_status`, forecast reads; does the agent see the
expected regime and water baseline on opening?

## What works (`source-verified`, `runtime-probed`)

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts`) is
  registered (order 114, phase `*`, read-only) and returns `regime`, `history`,
  `definition` (catalog regime with `precipitation_multiplier`,
  `temperature_delta_c`, `growing_season_shift_days`), `lastUpdateYearIndex`
  and `lastUpdateDay`.
- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`, via
  `observe-views.ts#projectWeatherView`) publishes a rich weather block:
  `tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`,
  `relativeHumidityPct`, `isWetDay`, `pWetTomorrow`, `meteorologicalSeason`,
  `dailyAnchorGapMm`, `seasonAnchorGapMm`, `solarAnchorGapMj`, `workWindow`,
  `workWindowForecast`, `heatDome`, `forecastBand`, `forecastOutlook`,
  `trafficabilityByFieldId` and `worstCase`.
- `get_field_status`
  (`src/farmbench/tools/registry/observability.ts`) publishes per-field
  `trafficable`, `soilWaterMm`, `soilTempC`, `soil`, `drainage`,
  `fieldWaterBudget`, `waterFilledPoreSpace`, `trafficabilityReason`,
  `rainMmLast24h`, `rainMmLast48h` and `seasonPrecipMm`.
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts`) returns a
  point forecast for 1–7 days with confidence intervals (coarse without the
  `weather_premium` subscription, tighter with it).
- `manage_work_windows` (`action:'read'`) is reachable and returns
  spray/harvest/outdoor windows.

Runtime seed-1 orientation probe:

- `get_climate` **before** any tick: `{ regime: null, history: [], definition: null }`.
- `get_climate` after the first `end_phase`: `climate-normal` (`kind: neutral`,
  `precipitationMultiplier: 1`).
- `get_observation.weather` at day 1: `isWetDay: true`, `pWetTomorrow: 0.169`,
  `meteorologicalSeason: "MAM"`, `dailyAnchorGapMm: -1.405`,
  `seasonAnchorGapMm: -1.405`, `forecastBand` present.
- `get_field_status` at day 1: `fields` array with `seasonPrecipMm`, rain
  accumulators, `soilWaterMm` and `trafficabilityReason`.

## What is broken or missing

- **Medium — opening regime is null.** `buildStartingState`/`createRun` leave
  `state.climate` undefined; `createClimateSystem` only populates it on the
  first tick. The agent's first orientation call sees no regime. (F-06)
- **Medium — "anchor gap" is not the Ames anchor.** `seasonAnchorGapMm` is
  computed by `amesPrecipitationAnchorGapForSeason`, which subtracts a pro-rated
  `LIVE_NORMAL_ANNUAL_PRECIP_MM` (805 mm), not `AMES_ANCHOR` (959 mm). (F-04)
- **Low — `get_field_status` has no anchor gap.** The seasonal rain total is
  shown but the comparison is not. (F-08)

## Fixes

- Initialize `state.climate` in `src/farmbench/engine/scenario.ts#buildStartingState`
  or immediately in `createRun` by calling `advanceClimateState` with the
  resolved run seed and catalog.
- Expose `anchorBasis` next to `seasonAnchorGapMm` in
  `observe-views.ts#projectWeatherView`, or add a separate
  `amesAnchorGapMm` using `AMES_ANCHOR.annualPrecipitationMm`.
- Add `seasonAnchorGapMm`/`anchorBasis` to each `get_field_status` row.
