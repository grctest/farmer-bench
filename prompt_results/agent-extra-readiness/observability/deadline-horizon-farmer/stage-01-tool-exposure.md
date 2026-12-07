# Stage 1 — Tool exposure

Is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_observation` and `get_upcoming_obligations` are registry tools (tools/registry/finance.ts:72+, tools/registry/observe.ts) |
| Reachable | Pass | Observation is built every round by `buildObservation` (observe.ts:2931) |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Pass (source) | deadlines slice is part of `Observation` (observe.ts:3520) |
| Observable/recoverable | Pass | deadlines carry `enablingTool` (observe-alerts.ts:522) |
| Settled/durable | n/a | read-only view |
| Repeatable/economical | Pass | pure reader, no mutation |

- Tool/schema: `get_upcoming_obligations` accepts `horizonDays` (prompt.ts:196); `get_observation` is read-only.
- Registration/availability: `get_upcoming_obligations` is registered in the finance domain; the observation is produced by the dispatcher each round.
- Handler: `tools/registry/finance.ts:993-994` returns `...upcomingObligationItems(state, requested)` plus `deadlines: upcomingNamedDeadlines(state, requested)`.
- Engine mutation: none (read-only).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: n/a.
- Observation/alert: `Observation.deadlines` published at observe.ts:3520.
- Ledger/NAV: n/a.
- Source symbol: `src/farmbench/tools/registry/finance.ts` (finance tool entries), `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified.
