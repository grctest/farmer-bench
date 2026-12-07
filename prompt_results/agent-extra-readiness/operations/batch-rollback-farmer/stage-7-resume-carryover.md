# Stage 7 - Resume/carry-over residue

Do work-order carry-over fields inside `run.state` survive because `run` is held by reference?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_observation` shows paused orders and `get_action_capacity` shows `pausedOrders`, `resumeTelemetry` (`tools/registry/scheduler.ts`, 248-262, 328-329). |
| Reachable | Yes | Tools such as `pause_work_order`, `resume_work_order`, `set_resume_conditions`. |
| Executed | Yes | Any batch containing them. |
| Effective | Yes | `session.run = snapshot.run` restores the pre-batch state object. |
| Observable | Yes | Paused status, `pausedDay`, resume telemetry visible after the batch. |
| Settled/durable | Yes | Work-order rows are in state and checkpoint-truncated. |
| Repeatable | Yes | Deterministic state object. |

## Trace

- **Tool/schema:** `pause_work_order` (`scheduler.ts`, 441-482), `resume_work_order` (1293-1458), `set_resume_conditions` (1231-1289).
- **Handler:** return new state objects (`{...state, workOrders}`).
- **Engine mutation:** replaces `session.run` with a new `FarmRun` (`dispatcher.ts`, 1536, 1588), never mutates the old object.
- **Scheduler/Night caller:** `runScheduler` pauses/completes orders at Night (`engine/scheduler/index.ts`).
- **Persisted state/invariants:** carry-over fields (`pausedDay`, `resumeConditions`, `pausedReason`) live in `WorkOrderState` inside `run.state`.
- **Observation/alert:** `get_action_capacity` paused order list.
- **Ledger/NAV:** sunk-cost bookings are in the restored state.
- **Source symbol:** `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` (line 71), `#restoreSessionMutable` (line 106).
- **Evidence class:** source-verified.

## Result

Functional under the engine's immutable-state convention. Because the snapshot holds the *old* `FarmRun` object and every tool returns a *new* state, carry-over fields are correctly restored: the suspected "survive a rollback" residue does not occur for normal handlers. It would only occur if a handler mutated nested state in place - no live in-place mutator was found (finding F09-2).
