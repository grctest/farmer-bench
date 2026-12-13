# Findings and fixes - rainfall regime

Severity-ranked, source-verified findings with exact file/symbol fixes and
regression scenarios. Runtime claims are `not re-probed`.

## Critical

None.

## High

### H-1 Generator mean precipitation (805 mm) contradicts the Ames anchor (959 mm)

- **Where:** `src/farmbench/engine/weather.ts:196-213` (`MONTHLY_NORMALS`),
  `src/farmbench/engine/calibrated-weather.ts:18-41` (`AMES_ANCHOR`,
  `LIVE_NORMAL_ANNUAL_PRECIP_MM`, `amesPrecipitationAnchorGapMm`),
  `src/farmbench/engine/weather.ts:396-412` (amount scaling).
- **What:** `dailyWeather` scales every wet-day Gamma amount so expected daily
  precipitation equals `monthlyNormal / monthLength`. The monthly normals sum
  to 805 mm, so the generator's expected annual total is 805 mm while every
  anchor-gap read compares realized rain with 959 mm. `amesPrecipitationAnchorGapMm()`
  returns 154 mm but has no caller, so the discrepancy is documented only in
  an unused helper.
- **Fix:** reconcile `MONTHLY_NORMALS` to the 959 mm anchor (raise monthly
  values by 959/805 while keeping the seasonal shape), or change the
  observation gap to compare against the generator's own normal and report
  the anchor separately as a calibration target. Add a band test asserting the
  annual expected total is within 10% of `AMES_ANCHOR.annualPrecipitationMm`.
- **Positive regression:** for seed 1, `seasonAnchorGapMm` at day 365 is within
  the published tolerance of zero in a normal regime.
- **Negative regression:** a drought regime still reads a materially negative
  gap, and the monthly normal sum test fails if a month is edited without the
  total.

### H-2 `get_weather_forecast` rows omit wet/dry band and streak

- **Where:** `src/farmbench/tools/registry/observe.ts:551-556` (call without
  field options), `src/farmbench/engine/weather.ts:639-642` (wet fields only
  when a catalog is present).
- **What:** the forecast's own truth carries `isWetDay`, `pWetTomorrow` and
  `meteorologicalSeason`, but the tool drops all three, so the rainfall-regime
  agent cannot see the band or spell state in its primary forecast read.
- **Fix:** attach the wet/dry fields unconditionally in `forecastWeather`
  (they come from the truth `DailyWeather` and need no catalog), or have
  `get_weather_forecast` call `wetStateForDay(seed, targetDay, regime)` and
  merge `isWetDay`, `pWetTomorrow`, `wetStreakDays`, `dryStreakDays` and the
  Gamma band id into each row.
- **Positive regression:** a seven-day forecast row includes `pWetTomorrow`
  and a `band` value in every row.
- **Negative regression:** the point values and confidence bands are unchanged
  for a fixed seed/day.

### H-3 No season-scale regime or rainfall-tracking tool

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:2700-2726`
  (`get_climate`).
- **What:** `get_climate` returns only regime, history, definition and update
  stamps. There is no tool that answers "season-to-date rain vs anchor",
  "wet days so far", "longest dry spell" or "current Markov state". The agent
  must reconstruct all of it from the observation.
- **Fix:** extend `get_climate` (or add `get_rainfall_regime`) with
  `seasonToDatePrecipMm`, `anchorGapMm` via
  `amesPrecipitationAnchorGapForSeason`, `wetDays`, `currentWetStreakDays`,
  `currentDryStreakDays`, `pWetTomorrow`, and the current Gamma band. Reuse
  `wetStateForDay` and `weatherForStateRead` so there is one authority.
- **Positive regression:** the tool returns a wet-day count that equals a
  manual count of `dailyWeather(seed, day).isWetDay` for days 1..clock.day.
- **Negative regression:** with no seed the tool returns the persisted regime
  only, without fabricated statistics.

## Medium

### M-1 Markov transitions imply about 141 wet days per year, not 101.8

- **Where:** `src/farmbench/engine/calibrated-weather.ts:139-190`
  (`WET_DRY_MARKOV`, `wetDayStationaryProbability`), anchor at
  `calibrated-weather.ts:18-31`.
- **What:** stationary wet fractions are 0.393 (MAM), 0.532 (JJA), 0.322
  (SON), 0.292 (DJF), a weighted mean near 0.386. The anchor is 101.8 wet days
  (0.279). The Gamma amount scale hides the excess by making wet days lighter.
  The transition convention is also flagged unconfirmed in the code
  (`calibrated-weather.ts:132-137`).
- **Fix:** confirm the source convention, then recalibrate `WET_DRY_MARKOV`
  so the day-weighted stationary fraction is 101.8/365 within tolerance. Add a
  band test on the annual wet-day count and on mean wet-day amount
  (959/101.8 mm). Do not retune the Gamma shape to compensate.
- **Positive regression:** the stationary wet-day fraction for each season is
  pinned by a test and the annual count is within 10% of 101.8.
- **Negative regression:** a wet regime still raises the wet-day probability
  by the 1.35 multiplier.

### M-2 Every year repeats the same weather for a seed

- **Where:** `src/farmbench/engine/weather.ts:251-264` (wet-chain draw keyed by
  seed only), `388-390` (temperature draws keyed by seed/day),
  `1680-1699` (`weatherYearFor`).
- **What:** no draw includes `yearIndex`, so years in the same regime have
  identical weather. Multi-year climate regimes only shift the threshold and
  amount multiplier.
- **Fix:** include the year index in the draw coordinates for multi-year
  paths (for example `uniform(seed, 'weather', day, 'day', 0, yearIndex)`)
  while keeping year zero bit-identical, or document explicitly that a
  multi-year run repeats one weather year and add a test pinning it.
- **Positive regression:** year one and year two of the same regime differ
  for a fixed seed.
- **Negative regression:** year zero hashes are unchanged.

### M-3 Scored environmental lens ignores the rainfall regime

- **Where:** `src/farmbench/engine/scoring.ts:603-729`
  (`environmentalQualityBreakdown`).
- **What:** the scored environmental quality is a soil N/P/K/compaction
  proxy. It does not price runoff, water balance, or the realized rainfall
  regime, so rainfall-regime skill is only indirectly rewarded.
- **Fix:** add a regime-aware component, for example bounded NAV for
  season-to-date water balance or erosion/runoff stamps
  (`src/farmbench/engine/infrastructure-assets.ts#drainageRunoffStampsFor`),
  behind a documented basis and with the existing haircut table.
- **Positive positive regression:** two states differing only in runoff stamps
  produce different environmental quality.
- **Negative regression:** a state with no regime or runoff seam is exactly
  neutral.

### M-4 The regime application can silently fall back to neutral

- **Where:** `src/farmbench/engine/weather.ts:2035-2067`
  (`weatherForStateRead` catches and retries without climate).
- **What:** if `applyClimateRegimeState` throws for any reason, the read
  returns a weather day with no regime instead of surfacing the error, so a
  regime bug becomes invisible neutral weather.
- **Fix:** catch only the known invalid-day range error, or annotate the
  returned day with `regimeFallback: true` and a notice so an agent can see
  the degradation.
- **Positive regression:** a malformed regime produces a visible fallback marker.
- **Negative regression:** a valid regime returns byte-identical weather.

## Low

### L-1 `dailyAnchorGapMm` is a one-day comparison

- **Where:** `src/farmbench/engine/observe-views.ts:1819-1822`.
- **What:** it calls the season pro-rater with `dayOfYear = 1` for a single
  day's rain, which is arithmetically one day but reads like a season gap next
  to `seasonAnchorGapMm`.
- **Fix:** rename to `todayRainVsDailyNormalMm` and document it, or pass the
  real `clock.day` and label it a cumulative gap.
- **Positive regression:** the field name and value agree with the documented
  window.
- **Negative regression:** `seasonAnchorGapMm` is unchanged.

### L-2 Empty forecast at day 365 returns OK

- **Where:** `src/farmbench/tools/registry/observe.ts:525`, `600-616`.
- **What:** `availableDays = min(days, 365 - clock.day)` is zero on the last day, so the tool returns `OK` with `forecasts: []`.
- **Fix:** return a terminal code or `availableDays: 0` with a `reason`.
- **Positive regression:** day 365 returns an informative code.
- **Negative regression:** days 1-364 are unchanged.
