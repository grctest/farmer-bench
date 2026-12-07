# Stage 1: Orientation

Does the agent see each order's current status and available operations before acting?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Work-order views in observation |
| Reachable | Yes | `get_observation`, work-order read tools |
| Executed | Yes | `buildObservation` |
| Effective | Yes | Status read from `state.workOrders` |
| Observable | Yes | `workOrders` view |
| Settled | n/a | Read-only |
| Repeatable | Yes | Pure |

## Trace

- Source: `buildObservation` derives `workOrders` from the observation tail
  (`src/farmbench/engine/observe.ts:2984`); terminal filtering uses
  `TERMINAL_WORK_ORDER_STATUSES` from `observe-views.ts:31`.
- Diagnostics: `queuedWorkOrderIds`/`unfinishedWorkOrderIds`
  (`src/farmbench/runner/phase-advance.ts:96-105`) surface in operator telemetry.
- Source symbol: `buildObservation` (`observe.ts:2931`).
- Evidence class: source-verified.

## Verdict

Functional. Status and outstanding-order diagnostics are visible before acting.
