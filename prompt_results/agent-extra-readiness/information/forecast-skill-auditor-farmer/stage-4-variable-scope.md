# Stage 4: Variable scope

Does `ForecastVariable` cover every variable the docs promise, including price?

- Stage gate: Exposed
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Weather variables | Pass | `info-state.ts:128-133` `tMaxC`, `tMinC`, `precipMm`, `rainProbability` |
| Price variable | Pass | `info-state.ts:133` `price` |
| Price recognized as a market-scored variable | Pass | `info-state.ts:168-171` `isPriceForecastVariable` |
| Weather interval variable set | Pass | `weather.ts:143` `keyof WeatherForecast['confidence']` (7 variables) |

## Trace

- Tool/schema: `ForecastVariable`.
- Registration/availability: exported `engine/info-state.ts`.
- Handler: n/a.
- Engine mutation: n/a.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: stored on `ForecastSubmission.variable`.
- Observation/alert: `toForecastRecordState` maps price to topic `price` (`info-records.ts:152-158`).
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/info-state.ts:128`
- Evidence class: source-verified

## What works

`ForecastVariable` is no longer weather-only: `price` is a first-class member, so the prompt's suspected seam does not reproduce.

## What is broken or missing for an AI agent

Note the two distinct `ForecastVariable` names: the submission union in `info-state.ts` (includes price) and the weather-forecast interval key union in `weather.ts:143` (weather only). They are intentionally different scopes; the weather one is not a blocker for price submission.
