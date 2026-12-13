# Stage 4 - Weather application

**Contract:** does the regime actually shift daily temperature and rainfall through the whole
season?

**Result:** yes. The persisted regime shifts temperature, precipitation amount, solar, wind and
recomputed humidity on every weather read, and the regime label also scales wet-day frequency in
the Markov chain. One resolver serves every read. Two appliers with different multiplier tables
remain (C-06). No runtime probe was run.

## Source chain

- `weatherForStateRead` (`src/farmbench/engine/weather.ts:2035-2067`) resolves the day through
  `resolveWeatherForDay` (`weather.ts:1988-2032`):
  - `regional = dailyWeather(seed, day, climateToWeatherRegime(resolvedKind))`
    (`weather.ts:1999-2003`), where the regime label drives the wet/dry Markov multiplier
    (`dailyWeather` -> `wetStateForDay`, `weather.ts:395`; `wetProbability` and
    `WET_REGIME_PROBABILITY_MULTIPLIER` 0.65/1/1.35 in
    `src/farmbench/engine/calibrated-weather.ts:151-177`);
  - the persisted regime is applied by `applyClimateRegimeState`
    (`weather.ts:2015-2019`, function at `:1927-1967`): precipitation multiplier, temperature
    delta scaled by severity, solar and wind multipliers, humidity re-derived from the shifted
    temperature/rain, and one heat-spike uplift;
  - the no-persisted-regime fallback is `applyClimateRegime` (`weather.ts:2004-2014`, function at
    `:1354-1421`), a legacy switch with its own literals.
- Work windows, agronomy, pests, forecasts and observation all read through this resolver or its
  delegates (`weatherForRunDay`, `weatherForField`).

## What works

- The regime is not a cosmetic label: a drought day is warmer and drier, a wet day cools and rains
  more, and humidity is recomputed from the shifted inputs rather than left at the neutral value
  (`weather.ts:1412-1419`, `:1958-1965`).
- Frequency and amount are separate authorities that multiply by design (wet-day odds from the
  Markov table, amount from the precipitation multiplier), documented at `weather.ts:1082-1090`.
- Growing-season shift reaches thermal time as a bounded +/-1% GDD per shifted day.
- One resolver prevents independent re-application of regime, storm gust and solar/wind effects.

## What is broken or missing

1. **C-06 - two regime appliers with separate multiplier tables.** `applyClimateRegime`
   (`weather.ts:1354-1421`) switches on kind with its own precipitation/ET/solar/wind literals
   (drought precip x0.35, ET x1.25), while `applyClimateRegimeState` (`weather.ts:1927-1967`) uses
   catalog fields and `REGIME_SOLAR_WIND` (`weather.ts:2074-2086`) and never scales ET. A
   persisted-climate day and a raw day can therefore differ in ET (and in amount), and
   `assertClimateRegimeShapeMatchesCatalog` (`weather.ts:1139-1169`) checks `CLIMATE_REGIME_SHAPE`
   only, not `REGIME_SOLAR_WIND`, so solar/wind multipliers can drift unnoticed.
2. **No ET field in the persisted regime record**, so the fallback's ET adjustment cannot be
   reproduced from state.
3. **The `variable` kind never persists**: `climateToWeatherRegime` treats it as normal
   (`weather.ts:1035-1042`) and `climateRegimeStateForYear` only sees concrete kinds.

## Fix

- Route the fallback through `applyClimateRegimeState` by constructing a shape record from the
  catalog definition at the call site, and delete the switch; extend
  `assertClimateRegimeShapeMatchesCatalog` to cover `REGIME_SOLAR_WIND`.
- If ET should respond to regime, add an ET multiplier to the persisted regime record and the
  catalog shape rather than keeping it only in the legacy branch.

## Regression scenarios

- **Positive:** a drought day has identical precipitation, ET, solar and wind whether or not the
  climate state is persisted, and a catalog solar-multiplier edit fails the assertion.
- **Negative:** neutral days are byte-identical and the heat-spike draw is still taken exactly once
  (`weather.ts:1347-1352`, `:1946-1949`).
