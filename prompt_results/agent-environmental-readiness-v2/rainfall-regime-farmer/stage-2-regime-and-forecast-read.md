# Stage 2 — Regime and forecast read

**Design intent.** `lat.md/weather.md#Forecasts` states forecasts carry intervals and confidence; the prompt asks whether wet/dry state, rain bands and confidence are exposed through the forecast tool.

**Exposed / reachable / functional**

- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:421-464`) generates 1-7 day forecasts with `forecastWeatherWithConfidence` (`src/farmbench/engine/weather.ts:553-581`), returning `confidence` intervals for tMin, tMax, precip, et0, solar, wind and RH. The tool is registered in the observe domain with `phase: '*'`, and the generated schema includes `days`, `fieldId`, `field_id` (`input-schema-fallbacks.json`).
- Prior audit flagged `src/farmbench/engine/forecastWeather.ts` as absent; **resolved** — `forecastWeather` and `forecastWeatherWithConfidence` now live in `weather.ts:491` and `:553`.
- Wet/dry state is live in `dailyWeather`'s `isWetDay`, `wetStreakDays`, `dryStreakDays`, `pWetTomorrow`, `meteorologicalSeason` (`weather.ts:394-400`), and surfaced through `buildObservation` (`observe-views.ts:1009-1017`).
- The rain bands themselves are named in source and consumed: `precipitationBandForMonth` → `gammaPrecipMm` (`weather.ts:337-351`, `calibrated-weather.ts:199-231`).

**Broken / missing for an AI agent**

- The forecast's precipitation band/intensity classification (summer convective vs spring stratiform) is **not returned** by the tool; the agent gets a point precip and a band but cannot see which calibrated regime/band produced it, so it cannot reason explicitly about "Gamma rain bands".
- `WET_DRY_MARKOV`'s wet-after-wet / wet-after-dry interpretation is documented as provisional and awaiting source confirmation (`calibrated-weather.ts:131-148`); the forecast the agent trusts inherits that uncertainty.

**Fix.** Add `band`, `wetStreakDays`, `pWetTomorrow` and `meteorologicalSeason` to the `get_weather_forecast` response and resolve the Markov convention with a documented source check.
