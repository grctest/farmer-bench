# Stage 2 — Regime and forecast read

## Scope

Wet/dry state, rain bands, and confidence exposed through the forecast tool.

## What works (`source-verified`, `runtime-probed`)

- Active regime is available from `get_climate`
  (`tools/registry/advanced-systems.ts#climateTool`) including the catalog
  definition (`precipitation_multiplier`, `temperature_delta_c`,
  `growing_season_shift_days`, provenance).
- Today's wet/dry state is available from `get_observation.weather`
  (`observe-views.ts#projectWeatherView`):
  - `isWetDay`, `pWetTomorrow`, `meteorologicalSeason`
  - `forecastBand`: `{ band: 'wet'|'dry'|'transition', wetStreakDays,
    dryStreakDays, pWetTomorrow, regime }`
  - `forecastOutlook`: 3-day rows built through
    `observe-alerts.ts#forecastBandDay` →
    `weather.ts#forecastWeatherWithConfidence` → `publishedForecastBand`,
    each with p10/p50/p90 for `tMinC`, `tMaxC`, `precipMm`, `et0Mm`,
    `solarMj`, `windMs`, `relativeHumidityPct` and
    `basis: 'advisory-forecast'`, `settlementInput: false`.
- `get_weather_forecast` returns 1–7 day point forecasts plus central-80%
  confidence intervals (`bandDetail: 'coarse'` free, `'premium'` with an active
  `weather_premium` subscription; sensor tightening via
  `weatherSensorMultiplier`).
- `get_extreme_outlook` (events registry), `submit_forecast` and
  `get_forecast_calibration` (info-economy) exist for extreme/regime scoring
  and forecast calibration feedback.

## What is broken or missing

- **High — forecasts ignore the active climate regime.**
  - `tools/registry/observe.ts#observeToolEntries` calls
    `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)`
    with no `climate`/`field`. In `weather.ts#forecastWeather`, because
    `field?.climateCatalog` is undefined and `field?.fieldId` is undefined, the
    truth path falls back to `dailyWeather(seed, targetDay)` (normal regime).
  - `observe-views.ts#projectWeatherView` passes `{yearIndex, climate}` in
    `forecastBandDay`, but `forecastWeather` still takes the normal path because
    there is no `fieldId`/`climateCatalog`.
  - Runtime seed-1 drought probe (day 5, horizon 1): `weatherForRunDay` truth =
    0 mm / 10.2 °C; `forecastWeatherWithConfidence` = 1.5 mm / 9.4 °C.
  - Consequence: under drought/wet/heat regimes the forecast is systematically
    wrong and can contradict the settled weather. (F-01)
- **Medium — forecast rows omit wet/dry state and Markov streak.**
  `PublishedForecastBandDay` and `publishedForecastBand`
  (`observe-alerts.ts`) publish only weather variables, not `isWetDay`,
  `pWetTomorrow`, `wetStreakDays`/`dryStreakDays` or `meteorologicalSeason`.
  `forecastWeather` only attaches `isWetDay`/`pWetTomorrow` when
  `field?.climateCatalog` is present, which neither public caller supplies. (F-07)
- **High — no season-scale regime tool.** There is no tool that reports
  season-to-date rain vs anchor, wet/dry spell run lengths for the year,
  regime end day, or a seasonal outlook. The only seasonal gap is the current
  snapshot fields in `get_observation.weather`. (F-02)
- **Medium — the forecast window cannot cross the crop year.** Day 365 returns
  `INVALID_FORECAST_WINDOW`; there is no next-year regime projection. (By design,
  but relevant for a multi-month rain plan.)

## Fixes

- In `weather.ts#forecastWeather`, resolve the truth through
  `weatherForRunDay`/`weatherForStateRead` whenever `field?.climate` or
  `field?.yearIndex` is supplied; do not gate on `climateCatalog`.
- In `tools/registry/observe.ts`, pass
  `{ yearIndex: state.clock.yearIndex, ...(state.climate ? { climate: state.climate } : {}) }`
  into `forecastWeatherWithConfidence`.
- Add `isWetDay`, `pWetTomorrow`, `wetStreakDays`, `dryStreakDays`,
  `meteorologicalSeason` to `PublishedForecastBandDay`.
- Add a season-scale `get_climate_outlook` (or extend `get_climate`) exposing
  `seasonToDatePrecipMm`, `seasonAnchorGapMm`, `anchorBasis`, regime end day
  and spell-run summary.
- Add tests that a drought/wet regime makes the 1–7 day forecast differ from
  normal and matches `weatherForRunDay`.
