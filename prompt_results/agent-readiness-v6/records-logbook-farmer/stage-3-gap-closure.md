# Stage 3: Gap closure — records-logbook farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Completed recordable work orders versus filed entries; manual filing, `verify_field` backfill through `withAutoRecordedWorkOrders`, and scheduler completion through `recordCompletedWorkOrder`.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `verify_field` in `tools/registry/scheduler.ts` (order in scheduler group) | source-verified |
| Provider schema / fallback | Field/work-order ids registered | source-verified |
| Dispatcher validation | Work order must exist and be complete | source-verified |
| Handler | `scheduler.ts:1016` calls `withAutoRecordedWorkOrders(next)` | source-verified |
| Engine mutation | `operations-log.ts#withAutoRecordedWorkOrders` (136-141) materialises derived entries; `#recordCompletedWorkOrder` (147-157) appends per completion with workOrderId dedupe | source-verified |
| Scheduler / Night caller | `engine/scheduler/index.ts:2077` calls `recordCompletedWorkOrder` on completion | source-verified |
| Persisted state / invariants | `RECORDABLE_OPERATIONS = plant,spray,fertilize,harvest,till` (18-24); one entry per work order id | source-verified |
| Observation / alert | `operationsLogAlerts` lists unrecorded completed work | source-verified |
| Ledger / NAV / scoring | Coverage reaches verification readiness and scoring | source-verified |

## Positive path

A completed `spray` work order automatically gains a machine-filed entry carrying `workOrderId`; `verify_field` materialises any entry that bypassed the completion hook.

## Negative / guard path

`recordCompletedWorkOrder` returns the pristine state for a non-recordable or incomplete order, and deduplicates against an existing `workOrderId` (153-156).

## Exact source citations

- `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `#recordCompletedWorkOrder`, `#autoLoggedEntries`
- `src/farmbench/engine/scheduler/index.ts:2077`
- `src/farmbench/tools/registry/scheduler.ts:1016`

## Evidence labels

**source-verified**; no runtime probe. Prior-audit claims that these helpers were dead are **historical** and are closed in current source.

## Stage-specific findings

- **M-38-1 (Medium):** `allDueRecords` (`operations-log.ts:219-242`) treats a due record as satisfied by any entry with the same `action` and `targetId`, ignoring `workOrderId` (unlike the completion-hook dedupe at line 153). One filed entry can therefore satisfy several completed orders on the same field, and a stale entry can clear a new order.
- **M-38-3 (Medium):** `engine/commands.ts#executeCommand` is explicitly marked `@intentional-unwired` (line 1) and has no production caller; command/planning emissions never auto-file evidence, so this persona's paperwork must come from work orders, `verify_field`, or manual calls.
