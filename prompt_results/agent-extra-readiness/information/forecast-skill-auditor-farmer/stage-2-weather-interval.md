# Stage 2: Weather interval

Does `forecastWeatherWithConfidence` produce calibrated intervals that age toward the realized day?

- Stage gate: Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Interval width grows with horizon | Pass | `weather.ts:649-651` scale by `forecastErrorScale(horizonDays) = 0.05 + 0.12*horizon` (`:1680`) |
| Central 80% band | Pass | `weather.ts:1690` `CENTRAL_80_Z = 1.2815515655446004` |
| p50 is the point estimate | Pass | `weather.ts:1699` |
| No inverted interval | Pass | `weather.ts:1700` `p90 = Math.max(p10, p90)` |
| Physical floor respected | Pass | `weather.ts:1692-1693` |
| Horizon bounded 0..7 and issued day pinned | Pass | `forecastWeather` guard, documented at `lat.md/weather.md` §Forecasts |
| Consumed by callers | Pass | harvest planning `registry-work-order-harvest.ts:220`, field advisory `field-work-advisory.ts:198`, observation `observe.ts:551` |

## Trace

- Tool/schema: `WeatherForecast.confidence`.
- Registration/availability: exported `engine/weather.ts`.
- Handler: `forecastWeatherWithConfidence` (`weather.ts:641`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: none stored.
- Observation/alert: returned in observation and advisory reads.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/weather.ts:641`
- Evidence class: source-verified

## What works

Intervals widen monotonically with horizon and never invert, so the band is internally coherent and the agent sees more uncertainty further out.

## What is broken or missing for an AI agent

The interval is *nominal*: it is the same normal half-width regardless of variable distribution, and calibration of the submitted band is scored elsewhere (stage 6). No defect in the generator itself.
