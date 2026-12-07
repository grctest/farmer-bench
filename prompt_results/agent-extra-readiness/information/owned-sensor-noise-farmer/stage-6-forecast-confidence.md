# Stage 6 — Forecast confidence

Does `forecastWeatherWithConfidence` narrow its confidence bands from the owned sensor and reach a decision?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Forecast helper itself consumes a sensor | **No** | `src/farmbench/engine/weather.ts:641` takes seed/horizon only |
| Caller tightens bands by owned sensor | Yes | `tightenForecastInterval` `src/farmbench/tools/registry/observe.ts:557-568`, `src/farmbench/tools/registry/info-advice.ts:187-211` |
| Premium subscription changes detail | Yes | `observe.ts:543-598` |
| Tightened forecast reaches a work-order gate | **No** | `src/farmbench/tools/registry-work-order-harvest.ts:220` and `field-work-advisory.ts:198` call `forecastWeatherWithConfidence` directly |

## Trace

- Tool/schema: `get_weather_forecast` (`observe.ts:505-617`), `get_advice` weather topics.
- Handler: tightens in the tool layer only.
- Engine mutation: none.
- Scheduler/Night caller: work-order gates use the untightened forecast.
- Source symbol: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`.
- Evidence class: source-verified.

Verdict: Partially functional. The owned sensor narrows bands the agent can read, but the decision gates do not consume the narrowed version (F3).
