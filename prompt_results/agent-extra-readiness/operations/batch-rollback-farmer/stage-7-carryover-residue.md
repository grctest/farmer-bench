# Stage 7 - Resume / carry-over residue

## The seam

`snapshotSessionMutable` stores `run: session.run` **by reference** (`session-snapshot.ts:71`); `restoreSessionMutable` reassigns that same object (`:106`). Work-order carry-over state (`pausedDay`, `priority`, `status`, `resumeConditions`, auto-cancel counters) lives inside `run.state.workOrders`, so its rollback depends entirely on the engine never mutating `run.state` in place.

## Verification

- Every mutating dispatcher call builds a new run: `let nextRun = { ...session.run, state: nextState }` (`dispatcher.ts:1556`) and `session.run = nextRun` (`:1608`); phase advancement returns new runs (`src/farmbench/runner/phase-advance.ts#advanceSessionPhase`, `:109`).
- Scheduler carry-over code rebuilds arrays instead of mutating them, e.g. `const workOrders = [...created.state.workOrders]` (`src/farmbench/tools/registry-work-orders.ts:2410`), `workOrders[index] = queueWorkOrder(...)` then `{ ...proposed.state, workOrders }` (`:2600-2603`).
- A targeted search for in-place assignments to `state.workOrders`, `pausedDays`, `priority`, `state.finance.*` and `state.clock.*` found no writer in `src/farmbench` (only reads/comparisons).
- Night carry-over runs inside `endPhase` (`src/farmbench/engine/facade.ts#endPhase`, `facade.ts:301`), which returns a new run; the overdue bump (`OVERDUE_BUMP_CAP`) and auto-cancel therefore roll back with the restored reference.

## Verdict

For the current code the reference-held `run` is **not** a live defect: carry-over fields revert because the engine is immutable-by-convention. It is a residual risk (F6): any future in-place mutation of nested state would silently escape the snapshot, since `run.state` is never deep-cloned. A cheap hardening is to snapshot the specific carry-over fields or freeze state in development.

Docs basis: `lat.md/scheduler.md#Carry-over and resume` (`MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`, `autoResumeDecision`).
