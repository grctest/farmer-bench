# Stage 1 - Orientation

Does the agent see paused/overdue status, day counters and resume rules before acting?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `get_scheduler_status` and `get_resume` are registered scheduler tools. |
| Registration/availability | `get_resume` is `phase: '*'`, read-only (`src/farmbench/tools/registry/scheduler.ts:1160-1164`). Status exposes `pausedOrders`, `resumeTelemetry` and owner status (`src/farmbench/tools/registry/scheduler.ts:323-332`). |
| Handler | `carryoverObservation` maps paused/overdue orders into `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, `windowOpen` (`src/farmbench/engine/observe.ts:2725-2760`). |
| Engine mutation | None; read-only view. |
| Scheduler/Night caller | Observation is built from live farm state each round. |
| Persisted state/invariants | Reads `WorkOrderState.pausedDay`, `pausedYearIndex`, `overdueBumps`, `dueDay`, `dueYearIndex`. |
| Observation/alert | The carry-over rows are the orientation surface. `get_resume` additionally returns `autoCancelPausedDays` and, for a paused order, the decision/reason (`src/farmbench/tools/registry/scheduler.ts:1185-1225`). |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/engine/observe.ts#carryoverObservation`; `src/farmbench/tools/registry/scheduler.ts` (`get_resume`). |
| Evidence class | source-verified. |

## Trace

The agent can see, for every paused or overdue order, how long it has been paused, how many days of machine hold remain, how many days overdue it is, how many bumps it has consumed, the bump cap, the auto-cancel day count and whether its window is still open. `get_resume` evaluates the same order against real state and returns `allowed`, `action`, `decisionCode`/`reason`, the sunk cost that would be booked on cancel, and the cancel cap.

One gap: the row publishes `autoCancelDays: AUTO_CANCEL_PAUSED_DAYS` for every order (`src/farmbench/engine/observe.ts:2749`), including overdue orders whose horizon is `OVERDUE_AUTO_CANCEL_DAYS`. Both are 21 today, so the number is not wrong, but the label conflates two constants that could diverge later.

This stage is functional.
