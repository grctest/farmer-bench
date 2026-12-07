# Stage 4 - Weather application

Does the regime actually shift daily temperature and rainfall through the
whole season?

## What works

- `resolveWeatherForDay` is the single resolution: it derives the regional day
  with the regime-aware wet/dry Markov, then applies the persisted regime
  (`src/farmbench/engine/weather.ts:1946-1990`).
- `applyClimateRegimeState` scales precipitation, min/max temperature, solar
  and wind by the persisted multipliers and `severity`
  (`weather.ts:1871-1925`), and recomputes humidity from the shifted values
  (`:1916-1923`).
- `weatherForStateRead` is the shared read path, used by forecasts and
  settlement (`weather.ts:1993-2005`, `:1932-1944`).
- `growingSeasonShiftDays` reaches thermal time through agronomy
  (`src/farmbench/engine/agronomy.ts:1330`).

## What is broken or missing

- Two regime-response authorities coexist. When no regime is persisted,
  `resolveWeatherForDay` calls `applyClimateRegime` with hard-coded switches
  (`weather.ts:1309-1354`): drought precip x0.35, tMax +2. The catalog shape
  and persisted path use drought precip x0.7, temperature +1.5
  (`weather.ts:1078-1084`). The same regime therefore has roughly double the
  rainfall impact on the year-zero/no-state path as on the persisted path.
- `applyClimateRegimeState` applies `severity` to the temperature and
  precipitation deltas but not to `growingSeasonShiftDays`, so a low-severity
  drought still gets the full -7 day shift.

## Fix

- Delete the hard-coded `applyClimateRegime` switch (or make it delegate to
  `applyClimateRegimeState` with the catalog shape) so one authority decides
  regime response.
- Scale `growingSeasonShiftDays` by `severity` as well.
