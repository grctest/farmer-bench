# Stage 6 - Forecast confidence

Verdict: **works at the tool level**. The engine function named in the prompt
takes no sensor input; the enabling tool applies the owned-sensor multiplier to
the confidence intervals.

## What the stage promises

`forecastWeatherWithConfidence` should narrow its confidence bands from the
owned sensor and reach a decision.

## What the code does

- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (646-686)
  computes the point forecast and symmetric intervals from horizon error
  scales. Its signature has no sensor or multiplier parameter (`field?: ForecastFieldOptions`, 651).
- The sensor tightening lives in the caller:
  `src/farmbench/tools/registry/observe.ts` `get_weather_forecast` (order 5,
  496-...): it reads `weatherSensorMultiplier(info?.sensors, current)` (534-540)
  and applies `tightenForecastInterval(interval, sensorMultiplier)` to each
  confidence interval (556-586).
- The paid weather advice does the same through `publishedForecast`
  (`src/farmbench/tools/registry/info-advice.ts:186-211`).

## What works

- Owning a weather station demonstrably narrows the published confidence bands
  of the free forecast and of paid weather advice (`SENSOR_CATALOG`
  farm_weather_station multiplier 0.5, info-sensors.ts:71-82).
- A `weather_premium` subscription further unlocks detailed bands while free
  readers get coarsened bands (observe.ts:586-606), so the band an agent sees is
  attributable to hardware plus subscription.

## What is missing

- The engine function itself is unchanged by sensors; any test that calls it
  directly cannot observe the fidelity benefit. This is a naming/layering gap,
  not a broken guarantee, because every public read goes through the tool.
- The bands reach decisions through `frostHarvestGate`/work-window advice in
  `get_advice` (`topic=frost`, info-advice.ts:136-150), so the path is live.

Runtime: **not re-probed**.
