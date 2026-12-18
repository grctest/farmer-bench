# Stage 6 — Forecast confidence

**Question:** do confidence bands narrow from the owned sensor, and do they reach a decision?

## What works (source-verified)

- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (lines 690–731) builds p10/p50/p90 bands from `forecastErrorScale(horizonDays) * 5/20/30` and `CENTRAL_80_Z`, with `forecastInterval` guarding against inverted intervals (lines 1750–1769). It is intentionally sensor-agnostic.
- `src/farmbench/engine/weather.ts#tightenForecastInterval` (lines 1778–1794) narrows any band by a scale factor without clipping signed temperature p10 to zero. It is the single tightening authority.
- **Dedicated tool path narrows bands from the owned weather station.** `src/farmbench/tools/registry/observe.ts#get_weather_forecast` (lines 500–609) computes `sensorMultiplier = weatherSensorMultiplier(info?.sensors, current)` (line 540), then applies `tightenForecastInterval` to every confidence variable when `sensorMultiplier < 1` (lines 561–583). A `weather_premium` subscription returns the detailed band; free readers get the same sensor-tightened band coarsened by `FREE_FORECAST_BAND_SCALE = 2` (lines 114–128, 584–602), so the sensor benefit survives (a 0.5 station still halves the free band). `bandDetail` discloses which tier was returned.
- **Paid advice narrows bands too.** `src/farmbench/tools/registry/info-advice.ts#publishedForecast` (lines 186–210) applies `tightenForecastInterval` with the sensor-inclusive `fidelityMultiplier` and is called from `get_advice` at line 608.
- The bands are advisory (`settlementInput: false`, `basis: 'advisory-forecast'`) and are consumed as decision inputs by an agent choosing fieldwork/planting/spray timing; `lat.md/weather.md#Forecasts` describes exactly this "skill-limited outlook an agent sees through the observation tools".

## What is broken or missing

- **F2 (Medium): the always-on observation bands never narrow from the owned sensor.** `src/farmbench/engine/observe-views.ts#forecastBandDay` (called at lines 2356 and 3740) and the per-field `weatherOutlook.band` (line 3822) delegate to `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` (lines 2095–2112) / `forecastBandDay` (2115–2131), which call `weather.ts#forecastWeatherWithConfidence` directly and copy intervals with the explicit comment "nothing re-drawn or re-scaled". No `weatherSensorMultiplier` and no `tightenForecastInterval` appear on this path. The same untightened forecast also backs `weatherView.forecastBand`, `weather.forecastOutlook` and field spray verdict bands in `buildObservation` (`observe.ts` lines 4241–4285). Live caller chain: `buildObservation` → `observe-views.ts#weatherView/fieldView` → `observe-alerts.ts#publishedForecastBand` → `weather.ts#forecastWeatherWithConfidence`. Result: the agent's default status view keeps showing pre-purchase band width even after buying a weather station, while `get_weather_forecast` shows the tightened band.
- **F3/L3 (Low): `forecastWeatherWithConfidence` has no fidelity parameter.** Nothing in its signature or body records the caller contract that bands must be tightened by `tightenForecastInterval`. A new call site can silently publish untightened bands, which is exactly what the observation path does today.

## How to fix

1. Give `src/farmbench/engine/observe-alerts.ts#forecastBandDay` an optional `fidelity` argument and apply `tightenForecastInterval` (with each variable's physical `minimum`) before `publishedForecastBand`. In `src/farmbench/engine/observe-views.ts`, compute `weatherSensorMultiplier(state.extendedSystems?.infoNetwork?.sensors, current)` once and pass it at lines 2356, 3740 and 3822. This keeps one forecast object per published band while making the always-on view reflect the purchased station.
2. Optionally add an optional `fidelity?: number` to `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` that applies `tightenForecastInterval` internally, and have all callers pass it; at minimum document the caller contract in the function's JSDoc next to `tightenForecastInterval`.

## Doc cross-reference

`lat.md/weather.md#Forecasts` says `tightenForecastInterval` "narrows a band by a sensor scale factor" and that `observe-alerts.ts#publishedForecastBand` copies every variable into p10/p50/p90 and backs the field outlook and spray verdict. The copy is implemented; the sensor scale factor is not applied on that copy path.
