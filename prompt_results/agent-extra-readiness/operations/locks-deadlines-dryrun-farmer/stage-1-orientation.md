# Stage 1 - Orientation

Do observations surface deadlines and any active three-strike locks before the agent acts?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | Deadlines: yes. Active locks: only in `get_observation` telemetry. |
| Reachable | Yes | `get_observation` (`dispatcher.ts`, 1539-1545). |
| Executed | Yes | Provider loop calls it. |
| Effective | Yes | `deadlines` assembled into the observation (`observe.ts`, 3520). |
| Observable | Partial | `phaseLocks` attached only by `withObservationRounds` (`tool-codes.ts`, 121-143). |
| Settled/durable | N/A | Read-only. |
| Repeatable | Yes | Deterministic state read. |

## Trace

- **Tool/schema:** `get_observation`; deadlines grouped in `observe-views.ts#buildAlertDeadlineSections` (3251, 3459-3475).
- **Registration/availability:** observe domain, phase `'*'`.
- **Handler:** `buildObservation` (`observe.ts`, 2485 `deadlines`, 2993, 3520).
- **Engine mutation:** none.
- **Observation/alert:** `deadlines` includes obligations, scheduled items, named deadlines on a bounded horizon (`NAMED_DEADLINE_HORIZON_DAYS`, `NEAR_TERM_DEADLINE_DAYS`), plus forced-window deadlines (3163-3185).
- **Ledger/NAV:** envelope only.
- **Source symbol:** `src/farmbench/engine/observe.ts#buildObservation`.
- **Evidence class:** source-verified.

## Result

Partial. Deadlines are surfaced with enabling tools and persisted-id tracking. Active three-strike locks are not part of the briefing; the agent sees them only if it calls `get_observation`, which merges `sessionOperatorTelemetry().phaseLocks` (`dispatcher.ts`, 597-618; `tool-codes.ts`, 139-141). Finding F10-3.
