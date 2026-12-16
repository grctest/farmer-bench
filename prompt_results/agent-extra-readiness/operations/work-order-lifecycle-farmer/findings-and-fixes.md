# Findings and fixes — work-order lifecycle

Verdict **READY-WITH-GAPS**: the transition table is authoritative and terminal orders cannot
be rebound, but several guards escape as harness faults and the terminal vocabulary is copied.

## F1 [Medium] Illegal lifecycle calls escape as `HARNESS_ERROR`

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#resumeWorkOrder` (work-orders.ts:847,850), `#advanceWorkOrder` (:1160), `#completeWorkOrder` (:1525), `#commitZone` (:1379) throw `TypeError`. `src/farmbench/runner/dispatcher.ts:1558` calls `src/farmbench/tools/tool-codes.ts#classifyToolError`, which maps every non-`FarmBenchError` to `HARNESS_ERROR` with `harness: true` (tool-codes.ts:912-928).
- **Why:** an agent's illegal resume or premature completion is attributed to the harness, not the agent, which corrupts failure attribution.
- **Fix:** throw `FarmBenchError('VALIDATION_ERROR', ...)` (or a dedicated work-order code) from these guards, matching `#assertTransition`.
- **Evidence:** source-verified (throw sites + classifier); committed-artifact (prompt seam note).

## F2 [Medium] Terminal-status set is duplicated outside its owner

- **Where:** `src/farmbench/engine/observe-views.ts:35` and `src/farmbench/runner/phase-advance.ts:32` each declare `TERMINAL_WORK_ORDER_STATUSES`; the owner is `work-orders.ts#WORK_ORDER_STATUSES`/`ALLOWED` (work-orders.ts:125,562).
- **Why:** adding a terminal status to the owner would silently leave both copies stale.
- **Fix:** export `isTerminalWorkOrderStatus` from `work-orders.ts` (derived from `ALLOWED[status].length === 0`) and delete the local sets.
- **Evidence:** source-verified.

## F3 [Low] `assertTransition` reports `LIMIT_REACHED`

- **Where:** `work-orders.ts#assertTransition` (work-orders.ts:1819-1827).
- **Why:** an invalid lifecycle edge reads as a capacity limit, so agents may retry with different resources instead of correcting the action.
- **Fix:** use `VALIDATION_ERROR` or a dedicated transition code.

## F4 [Low] Reserved storage operations in the public vocabulary

- **Where:** `work-orders.ts#WORK_ORDER_OPERATIONS` includes `store_grain`/`draw_grain` (work-orders.ts:98-102) with a comment that they are reserved; no creator path exists.
- **Why:** the published operation list promises operations the runtime cannot mint.
- **Fix:** remove them until implemented, or publish a reserved subset the observation labels.

## F5 [Low] Completion settlement is not once-only by construction

- **Where:** `work-orders.ts#completeWorkOrder` (work-orders.ts:1523).
- **Why:** it is idempotent on status, but downstream settlement keyed by order id could run twice on a double call.
- **Fix:** stamp `settledTick`/`settlementId` and gate downstream settlement on it.

## Verified working

- **source-verified** `ALLOWED` is the single transition table and terminal rows are empty (work-orders.ts:562-581).
- **source-verified** terminal transitions release machine/operator bindings (`withReleasedBindings`).
- **source-verified** persisted status/operation values are validated at the invariant gate (invariants.ts:825-830).
- **source-verified** `completeWorkOrder` is called from the live verify action (registry/scheduler.ts:852,891).
