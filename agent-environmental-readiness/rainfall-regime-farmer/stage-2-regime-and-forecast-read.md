# Stage 2 — Regime and forecast read

The persona reads the wet/dry state, the rain bands and forecast confidence before committing fieldwork. The good news is that `forecastWeatherWithConfidence` — which the prompt worried might be unreachable because `src/farmbench/engine/forecastWeather.ts` does not exist — **is** implemented in `weather.ts` and **is** reachable through `get_weather_forecast`. The bad news is that the forecast is skill-limited noise around the *legacy* rain generator with heuristic confidence bands, and the calibrated Markov/Gamma regime it is supposed to communicate is never applied in a scored year.

## What works

- `forecastWeatherWithConfidence` is defined in `src/farmbench/engine/weather.ts:289-317` (not a missing `forecastWeather.ts`). It returns a `WeatherForecast` (`weather.ts:55-68`) with a point forecast and p10/p50/p90 intervals for tMin, tMax, precip, ET0, solar, wind and humidity. [[lat.md/weather#Weather and climate#Forecasts]]
- The public tool is wired: `src/farmbench/tools/registry/observe.ts:59` imports the function; `get_weather_forecast` is registered at `observe.ts:412-493`, requires a run seed (`:438`), builds up to `availableDays` forecasts (`:452-455`), and tightens the confidence intervals with an on-farm weather-station sensor multiplier (`:461,475-482`).
- Provider reachability is adequate: `input-schema-fallbacks.json` lists `days`, `field_id` and `action` for `get_weather_forecast`, and `toolArgSchema` (`src/farmbench/tools/input-schema-fallbacks.ts:249-264`) types `days` as a number via the `days` numeric suffix, so an agent can request a 7-day outlook. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- The wet regime is *defined* and would matter: `CLIMATE_REGIME_SHAPE.wet` sets `precipitationMultiplier: 1.35` (`weather.ts:472-478`), `applyClimateRegime` multiplies wet-day precip by 1.45 (`weather.ts:624-629`), and `applyClimateRegimeState` scales a persisted regime by severity (`weather.ts:923-946`).

## What is broken or missing for an AI agent

- **The forecast forecasts the wrong generator.** `forecastWeather` (`weather.ts:233-286`) calls `dailyWeather(seed, targetDay)` as truth, then adds Gaussian noise (`pNoise` scaled by 20 mm at `:263-266`). `dailyWeather` is the legacy normals path (`weather.ts:103-148`), not `gammaPrecipMm` or `wetProbability`. A skillful forecast of a dead regime is still no signal about the calibrated regime.
- **Confidence is a fixed heuristic, not the calibrated Gamma bands.** `forecastErrorScale(horizon) = 0.05 + 0.12 * horizon` (`weather.ts:857-860`) feeds `precipitationSd = scale * 20` (`:297`), and `forecastInterval` builds ±1.28σ bands (`:863-875`). `PRECIPITATION_GAMMA`'s convective/stratiform shapes (`calibrated-weather.ts:143-146`) never inform confidence.
- **No wet/dry state is exposed.** `WET_DRY_MARKOV` and `PRECIPITATION_GAMMA` are re-exported by `weather.ts:9-13` but never read by generation; `wetProbability` (`calibrated-weather.ts:125-134`) has no caller outside tests. There is no tool returning "previous day wet / P(wet tomorrow) / season" — the agent cannot read the Markov state even conceptually.
- **The regime itself is invisible in a 365-day run.** `get_climate` reports `regime: null` in year zero (see [stage 1](stage-1-orientation.md)); `applyClimateRegime`'s wet branch is unreachable during the scored season. [[lat.md/weather#Weather and climate#Climate regimes]]
- **Uncalibrated/wet multiplier conflict.** `1.35` (catalog-shaped) versus `1.45` (hard-coded) is an unresolved inconsistency, and the Markov transition direction is explicitly flagged "provisional ... flagged for source confirmation rather than treated as verified" (`calibrated-weather.ts:108-110`).

## How to fix

- Drive `forecastWeatherWithConfidence`'s truth from the calibrated generator once it is wired (F-01), and derive precip intervals from `gammaPrecipMm`/`PRECIPITATION_GAMMA` quantiles rather than `forecastErrorScale`.
- Expose a `get_rain_regime` read tool (or extend `get_climate`) returning `season`, `previousDayWet`, `wetProbability`, `activeGammaBand`, `rainBandP50/P90`, and `amesAnchorGapMm`, with `enablingTool` for the fieldwork it should gate.
- Let a single-year scenario select a wet/dry regime and reconcile the 1.35 vs 1.45 multipliers into one source of truth before publication.

## Evidence

Source-verified: `weather.ts:55-68,233-317,410,472-478,624-629,857-875,923-946`; `observe.ts:59,412-493` tool registry; `input-schema-fallbacks.ts:249-264` and `input-schema-fallbacks.json`; `calibrated-weather.ts:108-110,125-134,143-146`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
