# Stage 6 — Forecast confidence

Question: does `forecastWeatherWithConfidence` narrow its confidence bands from the owned sensor and reach a decision?

## What works

- The bands are p10/p50/p90 built with `CENTRAL_80_Z` (1.28155) and `tightenForecastInterval` narrows them by a scale factor without inverting an interval (`src/farmbench/engine/weather.ts`).
- The owned weather station reaches the bands through the callers, not the function: `src/farmbench/tools/registry/observe.ts` (lines ~540–570) applies `weatherSensorMultiplier` to every interval of the `get_weather_forecast` rows, and `src/farmbench/tools/registry/info-advice.ts#publishedForecast` applies it to paid weather-topic advice (line ~608).
- Those reads feed real decisions: work-window/spray/harvest gates and the frost gate read forecast values and advice reads.

## What is broken or missing

- `forecastWeatherWithConfidence` itself takes no sensor input, so any other caller gets untightened bands; the fidelity promise lives at each call site (see F3).
- A weather station is the only kind that tightens weather bands; a rain gauge or soil probe does not, which is defensible but not stated in the catalog description.

## Evidence

- Source-verified: `weather.ts#forecastWeatherWithConfidence`; `observe.ts` lines 520–570; `info-advice.ts#publishedForecast`.
