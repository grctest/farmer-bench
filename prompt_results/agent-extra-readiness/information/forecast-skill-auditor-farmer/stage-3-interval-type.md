# Stage 3: Interval type

Does `ForecastInterval` carry the documented confidence bounds and variable identity?

- Stage gate: Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| p10 / p50 / p90 present | Pass | `weather.ts:136-141` |
| Variable identity field | Pass | `weather.ts:137` `variable?: ForecastVariable` |
| Identity stamped by the generator | Pass | `weather.ts:657-678` each interval passes its variable name |
| Identity preserved by tightening | Pass | `weather.ts:1722` spreads `interval.variable` |
| Identity preserved by coarsening | Pass | `observe.ts:118-122` `coarsenForecastInterval` delegates to `tightenForecastInterval` |

## Trace

- Tool/schema: `ForecastInterval`.
- Registration/availability: exported `engine/weather.ts`.
- Handler: `forecastInterval` (`weather.ts:1684`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: none.
- Observation/alert: intervals appear in `WeatherForecast.confidence`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/weather.ts:136`
- Evidence class: source-verified

## What works

Every generated interval carries its variable name, and the two transforms that touch intervals keep it.

## What is broken or missing for an AI agent

`variable` is optional at the type level, so a hand-built interval could omit identity; all in-repo producers set it. Not scored as a defect.
