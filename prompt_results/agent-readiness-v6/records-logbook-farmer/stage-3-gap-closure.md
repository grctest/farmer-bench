# Stage 3 — Gap closure (records farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
Compare completed recordable work orders with filed entries; manual filing, `verify_field` backfill via `withAutoRecordedWorkOrders`, ordinary scheduler completion, live callers of record helpers.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Due-list/status tools registered once. | source-verified |
| Reachable | Due derived from completed recordable work orders (`:219-242`). | source-verified |
| Executed | `recordCompletedWorkOrder:147` called by `scheduler/index.ts:2090`; `withAutoRecordedWorkOrders:136` called by `registry/scheduler.ts:1023`. | source-verified |
| Effective | Overmatch (M-38-1) and retention/coverage mismatch (M-38-2) remain. | source-verified |
| Observable/recoverable | `operationsLogAlerts:265` surfaces gaps per work-order id. | source-verified |
| Settled/durable | Bounded log persists; `assertOperationsLogState:1750`. | source-verified |
| Repeatable/economical | `executeCommand` intentionally unwired (`commands.ts:1`); not a live path. | source-verified |

## Complete trace
- **Tool/action/schema:** `file_log_entry`, `verify_field`, scheduler completion.
- **Registration/availability:** `records.ts:20`, `scheduler.ts` entries, `TOOL_REGISTRY:579`.
- **Handler:** `operations-log.ts#allDueRecords:219`, `#recordsDue:245`, `#operationsLogCoverage:250`, `#recordCompletedWorkOrder:147`, `#withAutoRecordedWorkOrders:136`, `#fileOperationsLog:176`.
- **Engine mutation:** backfills one machine-filed entry per recordable completed order (dedupe by `workOrderId` at `:153-156`).
- **Scheduler/Night caller:** `scheduler/index.ts:2090`; `registry/scheduler.ts:1023`.
- **Persisted state/invariants:** bounded operations log; `assertOperationsLogState:1750`.
- **Observation/alert:** `operationsLogAlerts:265`.
- **Ledger/NAV:** none; coverage affects scoring at `scoring.ts:939`.
- **Exact symbols:** `src/farmbench/engine/operations-log.ts:136,147,219,245,250,265`; `src/farmbench/engine/scheduler/index.ts:2090`; `src/farmbench/tools/registry/scheduler.ts:1023`; `src/farmbench/engine/commands.ts:1,69`.

## Positive path
Complete a recordable order; assert scheduler backfills its entry and coverage rises.

## Negative / guard path
File one generic entry for two completed orders; assert both remain due — currently **fails** (M-38-1). After 120+ entries, assert coverage still reflects recent missing records — currently **fails** (M-38-2).

## Findings raised in this stage
M-38-1 (Medium), M-38-2 (Medium). M-38-3 closed as intentional.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-38-1, M-38-2 remain open in current source. Current relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Historical stage analysis above is retained; no runtime probe was run.
