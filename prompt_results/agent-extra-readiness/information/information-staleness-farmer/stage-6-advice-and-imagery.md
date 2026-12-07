# Stage 6: Advice and imagery

Are advice and imagery dated and flagged on the same schedule?

- Stage gate: Effective + Observable
- Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Both share the 365-day algebra | Pass | `info-state.ts:307-343` used by both |
| Imagery flag window | Pass | `imagery.ts:84` = 2 days |
| Advice flag window | Pass | `info-state.ts:255` `ADVICE_FRESHNESS_WARNING_DAYS = 2` |
| Advice flag reaches the central observation | **Fail** | only `info-advice.ts:406,763` call `adviceAlerts` |
| Imagery flag reaches the central observation | Pass | `observe-views.ts:3406` |

## Trace

- Tool/schema: `get_advice`, `get_imagery_status`.
- Registration/availability: advice registry and imagery registry.
- Handler: `adviceAlerts` (`info-state.ts:268`), `imageryAlerts` (`imagery.ts:364`).
- Engine mutation: read-only.
- Scheduler/Night caller: none.
- Persisted state/invariants: `infoNetwork.adviceReads`, `extendedSystems.imagery.orders`.
- Observation/alert: imagery central, advice read-local.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/info-state.ts:268`, `src/farmbench/engine/imagery.ts:364`
- Evidence class: source-verified

## What works

Both use the same two-day pre-expiry warning and the same inclusive expiry predicate, so the schedule is consistent.

## What is broken or missing for an AI agent

The advice warning is only visible in the reply to a `get_advice` call. If the agent has stopped reading advice, the warning is never delivered. That asymmetry with imagery and consultation is the gap tracked as [F05-01](findings-and-fixes.md#f05-01).

## How to fix

Publish `adviceAlerts` in `buildObservation` alongside the other information alerts.
