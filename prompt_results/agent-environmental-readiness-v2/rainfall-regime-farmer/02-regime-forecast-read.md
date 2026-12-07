# Stage 2 — Regime and forecast read

Wet/dry state, rain bands and confidence should be exposed through the forecast tool so the agent can plan before committing fieldwork.

## What works

- `forecastWeatherWithConfidence` wraps a skill-limited point forecast in p10/p50/p90 bands (`src/farmbench/engine/weather.ts:641-681`), with error scaling by horizon (`forecastErrorScale = 0.05 + 0.12 * horizonDays`).
- `get_weather_forecast` returns per-day forecasts up to `365 - day`, tightens bands with a weather sensor, and coarsens them without a `weather_premium` subscription (`src/farmbench/tools/registry/observe.ts:548-599`).
- `get_climate` publishes today's `forecastBand` with `wetStreakDays`, `dryStreakDays`, `pWetTomorrow` and `regime` (`src/farmbench/engine/observe-views.ts:1783-1796`).

## What is broken or missing for an AI agent

- **Forecast rows omit band/streak information.** `get_weather_forecast` calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)` with no `catalog`/field option (`src/farmbench/tools/registry/observe.ts:551-556`). In `forecastWeather`, `isWetDay`/`pWetTomorrow` are attached only when a `catalog` is supplied (`src/farmbench/engine/weather.ts:634-636`). So the agent's multi-day forecast has no wet/dry label or transition probability per day; only the single current day in `get_climate` does. (High, F-1.)
- **No season-scale regime read.** `wetStateForDay` can resolve any day, but no tool exposes the season's Markov sequence or an aggregate wet-day count. The agent sees one day plus a running anchor gap, not the regime shape. (Medium, F-2.)
- The forecast is a perturbed view of *truth* with symmetric noise, so it cannot distinguish a real regime shift from noise beyond the band width; that is intended, but the band is the only signal and it omits the wet-state term.

## What is live

Confidence bands are computed and premium-gated, and the underlying generator is calibrated (solar anchor normalization at `src/farmbench/engine/weather.ts:360-365`).
