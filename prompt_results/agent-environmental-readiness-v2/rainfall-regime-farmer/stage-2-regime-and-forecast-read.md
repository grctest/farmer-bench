# Stage 2 — Regime and forecast read

Wet/dry state, rain bands and forecast confidence must be exposed through the forecast tool before fieldwork.

**Design intent:** `lat.md/weather.md#Forecasts` specifies p10/p50/p90 bands from `forecastWeatherWithConfidence`; `lat.md/weather.md#Daily weather` documents the calibrated Markov and Gamma bands; `lat.md/design-decisions.md#Evidence over claims` requires honest confidence labeling.

**What works (source-verified):** `forecastWeatherWithConfidence` (`weather.ts:572`) is reachable from `get_weather_forecast` (`tools/registry/observe.ts:464,519-565`), `get_buy_advice` (`info-advice.ts:127`) and observe views (`observe-views.ts:2010`); the absent `forecastWeather.ts` file is a non-issue because the implementation lives in `weather.ts`. Free bands are coarsened and premium bands tightened by sensor scale. Daily weather publishes `isWetDay`, `wetStreakDays`, `dryStreakDays`, `meteorologicalSeason`, `pWetTomorrow` (`weather.ts:394-400`), and the weather view surfaces several of these (`observe-views.ts:1490-1498`).

**What is broken (source-verified, Medium):** `get_weather_forecast` returns point values plus a confidence object and `bandDetail`, but not a `band`, `wetStreakDays` or `dryStreakDays` field, so an agent cannot read spell sequencing from the forecast tool. `WET_DRY_MARKOV` still flags the transition convention "provisional" (`calibrated-weather.ts:132-138`) rather than resolving it. No `get_weather_regime_status` tool exists; `get_climate` publishes regime/history only, not realized mm or anchor gaps (Medium, see F-2).

**Fix:** add `band`, `wetStreakDays`, `dryStreakDays` to the forecast response via `wetStateForDay(seed, targetDay)`; resolve and document the Markov pair convention in `lat.md/weather.md`; add a regime-status read tool backed by `amesPrecipitationAnchorGapForSeason`.

**Verdict:** forecast confidence is live and reachable; regime/streak fields and a dedicated regime read are missing.
