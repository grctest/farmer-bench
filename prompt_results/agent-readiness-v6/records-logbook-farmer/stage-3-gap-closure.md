# Stage 3 — Gap closure

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
Compare completed recordable work orders with filed entries; manual filing, `verify_field` backfill via `withAutoRecordedWorkOrders`, scheduler completion; live callers of record helpers.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | due-list/status tools registered once. | source-verified |
| Reachable | due derived from completed work orders. | source-verified |
| Executed | `recordCompletedWorkOrder` called by scheduler. | source-verified |
| Effective | coverage/due undercount/overmatch defects remain. | source-verified — M-38-1/M-38-2 |
| Observable/recoverable | `operationsLogAlerts` surfaces gaps. | source-verified |
| Settled/durable | bounded log persists. | source-verified |
| Repeatable/economical | `executeCommand` intentionally unwired; not a live path. | source-verified |

## Complete trace
- **Tool/action and schema:** `file_log_entry`, `verify_field`, scheduler completion.
- **Handler:** `operations-log.ts#allDueRecords:219` / `#recordsDue:245` / `#recordCompletedWorkOrder:147` / `#withAutoRecordedWorkOrders`.
- **Engine mutation:** backfills entries for completed recordable orders.
- **Scheduler/Night caller:** `scheduler/index.ts:2077` calls `recordCompletedWorkOrder`; `commands.ts#executeCommand:69` has no caller by design.
- **Persisted state/invariants:** `assertOperationsLogState`.
- **Observation/alert:** gap alerts per work-order id.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/engine/operations-log.ts#allDueRecords:219 / #operationsLogCoverage:250 / #recordCompletedWorkOrder:147; src/farmbench/engine/scheduler/index.ts:2077; src/farmbench/engine/commands.ts:1,69.

## Positive path
Complete a recordable order; assert scheduler backfills its entry and coverage rises.

## Negative / guard path
File one generic entry for two completed orders; assert both remain due (currently fails: M-38-1).

## Findings raised in this stage
M-38-1 (Medium), M-38-2 (Medium). M-38-3 closed as intentional.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
