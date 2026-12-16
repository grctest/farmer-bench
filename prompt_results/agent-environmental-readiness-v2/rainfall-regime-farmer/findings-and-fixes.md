# Findings and fixes - rainfall regime

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Forecast ignores the active climate regime

- Evidence: `src/farmbench/tools/registry/observe.ts#get_weather_forecast`
  calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, clock.day)`
  with no field options; `src/farmbench/engine/weather.ts#forecastWeather`
  then calls `dailyWeather(seed, targetDay)` whose `regime` defaults to
  `'normal'`. Settlement reads `weatherForStateRead`, which applies the
  persisted regime (`WET_REGIME_PROBABILITY_MULTIPLIER`).
- Impact: in a drought or wet year the agent forecasts a normal year. A
  rainfall-regime strategy is decisive exactly when this is wrong.
- Fix: thread the persisted climate regime (and `yearIndex`) into
  `forecastWeather` - e.g. resolve `state.extendedSystems?.climate` and call
  `dailyWeather(seed, targetDay, regimeForYear)` or `weatherForField` with the
  climate catalog - and add `regime` to the published forecast row.

### H2. The generator's normal total (805 mm) is 154 mm below the anchor it is compared against (959 mm)

- Evidence: `src/farmbench/engine/weather.ts#MONTHLY_NORMALS` sums to 805
  (`LIVE_NORMAL_ANNUAL_PRECIP_MM` in `calibrated-weather.ts`), and
  `dailyWeather` scales Gamma amounts to those monthly normals.
  `amesPrecipitationAnchorGapForSeason` pro-rates `AMES_ANCHOR.annualPrecipitationMm`
  = 959. `amesPrecipitationAnchorGapMm()` returns 154.
- Impact: the observation's `dailyAnchorGapMm`/`seasonAnchorGapMm` read about
  -154 mm in a normal year, so the agent cannot tell a genuinely dry season
  from the structural offset.
- Fix: either rescale `MONTHLY_NORMALS` so the annual total equals
  `AMES_ANCHOR.annualPrecipitationMm` (preserve monthly shape) or rename the
  readout to `liveNormalVsAnchorMm` and publish the realized-vs-live-normal gap
  separately. Register the chosen convention in
  `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`.

## Medium

### M1. No season-scale regime/precipitation outlook tool

- Evidence: `get_climate` reports regime and history only;
  `get_weather_forecast` is capped at seven days. The prompt's note calls this
  the top remaining caveat.
- Fix: add a `seasonOutlook` block (expected remaining precipitation from
  monthly normals, realized-to-date, regime multiplier) to `get_climate` in
  `src/farmbench/tools/registry/advanced-systems.ts`.

### M2. Forecast rows omit band and spell structure

- Evidence: `forecastWeather` returns only point variables; `isWetDay` and
  `pWetTomorrow` are added only when a climate catalog is supplied, and
  `wetStreakDays`/`dryStreakDays`/`meteorologicalSeason` are never returned.
- Fix: copy the wet-state fields from `dailyWeather` truth into the forecast row
  (labelled advisory), or expose `wetStateForDay` through a dedicated read.

### M3. Anchor gap is pro-rated linearly despite strong seasonality

- Evidence: `amesPrecipitationAnchorGapForSeason` computes
  `realized - 959 * day/365`.
- Fix: compare against cumulative monthly normals through `dayOfYear`.

### M4. Forecast cannot cross the year boundary

- Evidence: `availableDays = Math.min(days, 365 - state.clock.day)` in
  `get_weather_forecast`; `forecastWeather` rejects `targetDay > 365`.
- Fix: wrap the target into the next year index and include `yearIndex` in the
  forecast row; `weatherForStateRead` already accepts a year index.

## Low

### L1. Regime multiplier changes wet-day frequency, not intensity

- Evidence: `wetProbability` scales only the Markov probability; amounts stay
  Gamma-scaled to the monthly normal. `get_climate`'s "wet" label can be read as
  more intense storms.
- Fix: document in the climate readout that the regime scales frequency, or
  add an amount multiplier.

### L2. Markov transition convention flagged provisional

- Evidence: comment above `WET_DRY_MARKOV` (calibrated-weather.ts lines
  133-139) says the pair reading is unconfirmed and would invert under the
  dry-transition convention; `wetDayStationaryProbability` inherits it.
- Fix: confirm against the source and record the convention in the constant's
  doc comment and in `CALIBRATION_BANDS`.

## Checked and working

- `dailyWeather` really emits the calibrated Markov + Gamma rain;
  `validateDailyWeather` bounds it.
- `coherentRegimeSequence` suppresses multi-year whiplash deterministically.
- `weatherForRunDay` / `weatherYearFor` thread the regime through the state read
  path, and `wetStateForDay` materialises streaks.
- Forecast confidence is reachable (`forecastWeatherWithConfidence` lives in
  `weather.ts`; the prompt's `forecastWeather.ts` is absent but that is not a
  dead end), with premium bands behind `weather_premium`.
