# Stage 2 - Weather interval

Verdict: **works** for interval production and horizon aging; the producer and
the truth resolver disagree on the climate regime.

## What the stage promises

`forecastWeatherWithConfidence` should produce calibrated intervals that age
toward the realized day.

## What the code does

- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (646-686):
  `point = forecastWeather(...)`, `temperatureSd = forecastErrorScale(horizonDays) * 5`
  (precip 20, humidity 30), and `forecastInterval(point, sd, floor, variable)`
  per field. The error scale grows with horizon, so a 0-horizon forecast is
  tight and a 7-day one is wide.
- `forecastInterval` (around 1720-1750) returns `{variable, p10, p50, p90}`.
- Live callers: `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:555`),
  the paid weather advice `weatherAdviceGround`
  (`src/farmbench/tools/registry/info-advice.ts:129-134`), observation alerts and
  views (`src/farmbench/engine/observe-alerts.ts:1607,1636,2008,2029,2921`;
  `src/farmbench/engine/observe-views.ts:3193`);
  `src/farmbench/tools/registry/field-work-advisory.ts:23`.
- `forecastWeather` (`weather.ts:559-643`) resolves its point from
  `dailyWeather(seed, targetDay)` (line 596) unless field options supply a
  climate/catalog.

## What works

- Intervals are real, per-variable, and widen with horizon
  (`forecastErrorScale`).

## What is missing

- No climate regime is passed by any tool caller: `forecastWeatherWithConfidence`
  has no climate parameter (651), so the forecast is generated under the
  default `normal` regime, while the calibration truth (`weatherForRunDay`,
  `resolveWeatherForDay`, weather.ts:1988-2015) applies the year's regime from
  `climateRegimeForYear` (978-1030, which returns a non-neutral regime ~45% of
  years even with no catalog) or the persisted `state.climate.regime`
  (1995-1997). The interval is therefore calibrated against a different weather
  process than the one that scores it. FC-01.

Runtime: **not re-probed**.
