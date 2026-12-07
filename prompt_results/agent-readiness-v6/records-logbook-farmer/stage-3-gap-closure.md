# Stage 3 — Gap closure

Compare completed recordable work orders with filed entries; distinguish manual filing,
`verify_field` backfill through `withAutoRecordedWorkOrders`, and any ordinary scheduler
completion path.

## Tools / symbols

- `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` (`:153-165`),
  `#withAutoRecordedWorkOrders` (`:142-147`), `#autoLoggedEntries` (`:120-139`),
  `#allDueRecords` (`:258-284`)
- `src/farmbench/engine/scheduler/index.ts:2345` (`recordCompletedWorkOrder`)
- `src/farmbench/tools/registry/scheduler.ts:1118` (`withAutoRecordedWorkOrders`)
- `src/farmbench/engine/commands.ts#executeCommand`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | scheduler tool path registered | source-verified |
| Reachable | runs on work-order progress | source-verified |
| Executed | scheduler calls `recordCompletedWorkOrder` at completion (`scheduler/index.ts:2345`) | source-verified |
| Executed | scheduler tool calls `withAutoRecordedWorkOrders` (`scheduler.ts:1118`) | source-verified |
| Effective | completed recordable order gets a machine entry (`filedByAgent:false`) | source-verified |
| Observable | due list shrinks | source-verified |
| Repeatable | dedup by workOrderId | source-verified |

## Trace

- **Live callers confirmed:** `recordCompletedWorkOrder` is called from
  `src/farmbench/engine/scheduler/index.ts:2345`; `withAutoRecordedWorkOrders` from
  `src/farmbench/tools/registry/scheduler.ts:1118`. Ordinary completion **is** logged.
- **`executeCommand`:** intentionally unwired (`src/farmbench/engine/commands.ts:1-4`,
  `src/farmbench/validity/authority-map.ts:22-26`).
- **Manual entry matching:** `allDueRecords` treats an entry with no `workOrderId` as
  satisfying *any* completed order with the same action and field (`:268-274`) → M-38-1.
- **Auto/manual inconsistency:** `autoLoggedEntries` builds its "present" set only from
  entries that carry a `workOrderId` (`:123-132`), so a manual entry (no workOrderId) that
  already covers an order does not stop a second machine entry being appended → L-38-B.

## Assessment

**Partially functional.** The completion path is genuinely wired (not dead helpers), but the
due-record matcher over-clears and the auto path can duplicate a manual record.
