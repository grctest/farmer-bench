# Stage 3 — Work execution (solo)

**Stage verdict:** Partially functional.

**Scope:** `start_work_order`/`activate_work_order` with only the owner as operator, `get_action_capacity`, qualification gates, `verify_field`, `manage_*` chores, `end_phase`, `advance_one_day`, `reflect`, `end_day`; one-person capacity and round budgets.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/tools/registry/clock.ts#clockToolEntries` | source-verified | Activation/clock tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified | machine/operator aliases. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (881) | source-verified | Activation validation. |
| Handler | `src/farmbench/tools/registry-work-order-activation.ts:146-189` | source-verified | Machine binding, operator existence, owner injury/fatigue checks. |
| Engine mutation | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder` | source-verified | Order lifecycle. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified | Owner + serviceable fleet slots. |
| Persisted state / invariants | `src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` | source-verified | Terminal states enforced. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Resume conditions. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Fuel/wear postings. |

## Positive path

Owner activation binds an owned machine and the owner operator, rejects an unavailable/exhausted owner with `OPERATOR_EXHAUSTED`, and scheduler capacity derives from owner hours plus the serviceable fleet.

## Negative / guard path

`operatorExists` accepts any employed worker id (`activation.ts:150-157`), so qualification for hired hands is enforced elsewhere; for a solo run only `W-owner` is present. Direct `manage_*` chores are not work orders and therefore do not consume a scheduler slot or owner hour (SOL-02).

## Findings

- SOL-02 (Medium): direct chores bypass owner-hour accounting — [findings-and-fixes.md](findings-and-fixes.md).
