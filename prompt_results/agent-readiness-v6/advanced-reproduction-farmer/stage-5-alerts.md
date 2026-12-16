# Stage 5 — Alerts

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do pending/overdue AI alerts, enabling follow-ups, failure recovery and status persistence work?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts` |
| Observation | merged by `src/farmbench/engine/observe.ts#buildObservation`; enabling-tool names normalized by `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` against the live registry |
| Persisted state | protocol `aiYearIndex`/`aiDay`/`completed`/`succeeded`; alerts derived each read
| Recovery | a failed protocol is `completed: true, succeeded: false`; the agent can book another (subject to the lifetime cap)
| Ledger/NAV | read-only
| Invariant | n/a (derived)
| Evidence class | source-verified |

## Gates
Exposed pass (tools registered); Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
