# Stage 5: Submission

Can an agent actually submit and score a price forecast from the public tool surface?

- Stage gate: Reachable + Executed + Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Tool accepts `variable: price` | Pass | `info-economy.ts:1161-1173` parser maps price aliases (`:255-263`) |
| Price requires a crop subject with a quote | Pass | `info-economy.ts:1176-1189` via `isPriceForecastSubject` |
| Submission validated | Pass | `marketing-plan.ts:380-390` needs subject and positive value; interval positive (`:376-378`) |
| Stored on the info seam | Pass | `info-economy.ts:1278-1289` |
| Scored after a recorded close | Pass | `marketing-plan.ts:480-488` resolves via price resolver |
| Pending until close exists | Pass | `marketing-plan.ts:487` skips when `realized === null` |

## Trace

- Tool/schema: `submit_forecast`.
- Registration/availability: order 84, phase `*`.
- Handler: `info-economy.ts:1152-1311`.
- Engine mutation: appends the submission and the public forecast record.
- Scheduler/Night caller: market close recorded nightly (`market-rhythm.ts:110`, `market-system.ts:385`).
- Persisted state/invariants: `forecastSubmissions` capped at 500.
- Observation/alert: calibration block returned on submit.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry/info-economy.ts:1152`
- Evidence class: source-verified

## What works

A price forecast for a quoted crop is accepted, persisted and scored against the recorded close on its target day. This is the end-to-end path the suspected seam claimed was impossible.

## What is broken or missing for an AI agent

If a target day's close was never recorded, the submission stays silently pending with no reason surfaced (see [F08-04](findings-and-fixes.md#f08-04)).
