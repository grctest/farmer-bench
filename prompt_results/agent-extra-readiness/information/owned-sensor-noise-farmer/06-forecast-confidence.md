# Stage 6 — Forecast confidence

**Question:** does `forecastWeatherWithConfidence` narrow its confidence bands from the owned sensor?

**Source-verified — no, not in the function itself.** `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (lines 572-593) derives bands solely from `forecastErrorScale(horizonDays)` and `CENTRAL_80_Z`: temperature SD `0.05 + 0.12×horizon × 5`, precipitation ×20, humidity ×30, with `forecastInterval` floors. Its signature is `(seed, targetDay, horizonDays, issuedDay?, field?)` — there is no sensor or fidelity argument, and none of its callers passes one.

**Where narrowing actually happens:** `src/farmbench/tools/registry/info-advice.ts#publishedForecast` (lines 154-178) applies `tightenForecastInterval(interval, fidelity)` to each confidence band, where `fidelity` is the paid `get_advice` fidelity multiplier that includes `weatherSensorMultiplier` (line 430-435). The invoke handler calls it at line 489-492 only when the weather-topic read has a forecast. So a farm weather station narrows the **paid advice** forecast, but the standalone `get_weather_forecast` read returns the same wide bands before and after purchase.

**Fix:** add an optional `fidelity = 1` parameter to `forecastWeatherWithConfidence` and apply `tightenForecastInterval` inside it, then let the forecast tool pass `weatherSensorMultiplier(info.sensors, current)`. This makes the public forecast reflect ownership directly rather than only through the paid advice wrapper.

**Verdict:** the promised mechanic exists only behind `get_advice`. Medium orientation/fidelity gap.
