# Stage 2 — Status vocabulary

Question: is `WORK_ORDER_STATUSES` the complete set the runtime actually uses?

## What works

- **source-verified** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_STATUSES`
  (work-orders.ts:125) lists exactly ten statuses: proposed, reserved, queued, active,
  paused_weather, paused_operator, paused_zone_blocked, complete, cancelled, failed.
- **source-verified** `engine/state/invariants.ts:825` rejects any persisted order whose status
  is outside the array, so persisted state cannot carry an unpublished status.
- **source-verified** the transition table `ALLOWED` (work-orders.ts:562) is typed
  `Record<WorkOrderStatus, ...>`, so a new status fails compilation until it gets a row.

## Gaps

- The terminal subset is re-declared instead of derived:
  `src/farmbench/engine/observe-views.ts:35` and
  `src/farmbench/runner/phase-advance.ts:32` both define their own
  `TERMINAL_WORK_ORDER_STATUSES` set (`complete`, `cancelled`, `failed`). A new terminal status
  would silently not be terminal in those views.

## Fix

- Export `isTerminalWorkOrderStatus(status)` from `work-orders.ts` (derived from `ALLOWED` having
  no outgoing edges) and replace both local sets.
