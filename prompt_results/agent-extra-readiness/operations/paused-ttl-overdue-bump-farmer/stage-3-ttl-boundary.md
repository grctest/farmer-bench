# Stage 3 - TTL boundary

## Constant

`AUTO_CANCEL_PAUSED_DAYS = 21` (`src/farmbench/engine/scheduler/carry-over.ts:96`) with the comparator `isPastAutoCancelThreshold(daysPaused) => daysPaused >= 21` (`:105-107`).

## Live enforcement

- Night pass: `src/farmbench/engine/scheduler/index.ts:2281-2296` cancels any paused order whose `pausedDays >= AUTO_CANCEL_PAUSED_DAYS`, with a `STALE_PAUSED_ORDER` notice.
- Resume decision: `autoResumeDecision` (`carry-over.ts:685-695`) cancels at the same threshold (all cancel kinds are pausable, `:360-368`), used by the Night resume plan (`index.ts:2396-2413`), `resume_work_order` (`registry/scheduler.ts:1379`), `activate_work_order` (`:391`) and automation (`engine/automation.ts:565`).

## Boundary behaviour

At exactly 21 days the order cancels (`>=`), consistent with `lat.md/scheduler.md#Carry-over and resume` ("a pause of exactly 21 days always cancels").

## Defect

The Night path does **not** call the shared comparator - it re-implements `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline (`index.ts:2284-2285`). The doc and the helper comment (`carry-over.ts:98-104`) claim a single comparator shared by the Night path and `autoResumeDecision`; today the two agree numerically, but the guarantee is not enforced by the code (F1). Also note `automation.ts:565` reuses the comparator for a different concept (stale proposed irrigation orders aged from `createdTick`), coupling two caps to one constant.

## Fix

Call `isPastAutoCancelThreshold(pausedDays(...))` at `index.ts:2284` (or extract the whole guard), and give the automation staleness its own named threshold.
