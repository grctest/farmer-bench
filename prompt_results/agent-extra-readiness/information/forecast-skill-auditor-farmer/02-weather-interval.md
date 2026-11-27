# Stage 2 — Weather interval

Does `forecastWeatherWithConfidence` produce calibrated intervals that age toward the realized day?

## What works

- `forecastWeatherWithConfidence` (`src/farmbench/engine/weather.ts:572-595`) wraps `forecastWeather`'s point estimate in p10/p50/p90 bands built by `forecastInterval` (line 1400) using `CENTRAL_80_Z = 1.2815515655446004` (line 154). **[source-verified]**
- Width scales with `forecastErrorScale(horizonDays) = 0.05 + 0.12 * horizonDays` (`weather.ts:1395-1397`): as the target day approaches (`horizonDays → 0`), bands narrow toward ±0.05σ factor. Point noise uses the same error scale (`weather.ts:541-553`). **[source-verified]**
- `forecastInterval` clamps physical floors and avoids publishing inverted intervals (`weather.ts:1407-1411`); `tightenForecastInterval` narrows bands by a sensor scale without clipping signed temperature p10 to zero (`weather.ts:1421-1432`). **[source-verified]**

## What is broken / missing

- "Calibrated" is an approximation: bands use a fixed normal quantile and an analytic σ, not empirical coverage of submitted intervals. `forecastIntervalCoverage` scores realized containment (`weather.ts:1447+`) but does not feed back into band width — the mechanic is observable, not self-calibrating. **[source-verified]**
- `issuedDay === targetDay - horizonDays` is enforced (`weather.ts:522-529`), so a forecast cannot be re-issued with a different horizon for the same day; aging is produced by recomputation on a new day, not by a stored forecast's band tightening. **[source-verified]**

## Fix

Publish a coverage-to-band feedback (or label the bands explicitly "nominal 80%, not empirically calibrated") and expose `issuedDay` in the returned `WeatherForecast` so an agent can audit aging.
