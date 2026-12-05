# Stage 3 - Gap closure

## Scope

Compare completed recordable work orders with filed entries; distinguish manual
filing, `verify_field` backfill through `withAutoRecordedWorkOrders`, and any
ordinary scheduler completion path. Do not assume `recordCompletedWorkOrder` or
`executeCommand` has a live caller.

## Trace

- `RECORDABLE_OPERATIONS` is `plant`, `spray`, `fertilize`, `harvest`, `till`
  (`engine/operations-log.ts:17-24`).
- `recordCompletedWorkOrder` (`:153-165`) appends one bound machine entry per
  completed recordable order, never duplicating an existing bound entry. It has a
  **live caller**: `engine/scheduler/index.ts:2269` on the order-progress path.
- `withAutoRecordedWorkOrders` (`:142-147`) materialises derived entries for
  completed recordable orders that lack a bound entry. It has a **live caller** in
  the scheduler tool handler (`tools/registry/scheduler.ts:1100`), not in
  `verify_field` itself.
- `executeCommand` (`engine/commands.ts:69-117`) is marked
  `@intentional-unwired` at the top of the file and in
  `validity/authority-map.ts:26`: no tick or work-order completion invokes it. It is
  a public planning/CLI surface only.
- `allDueRecords` (`operations-log.ts:256-282`) treats a completed order as
  recorded when either a bound entry matches `workOrderId` + action, **or** an
  unbound entry matches action + `targetId === order.fieldId`.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| scheduler completion hook | engine path from `runScheduler` | `recordCompletedWorkOrder` | appends bound machine entry | scheduler tick (`scheduler/index.ts:2269`) | `operationsLog[]` | coverage | none | `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` | source-verified | Executed pass |
| `withAutoRecordedWorkOrders` | scheduler tool handler | materialises missing bound entries | appends rows | tool call at `scheduler.ts:1100` | `operationsLog[]` | coverage | none | `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders` | source-verified | Executed pass |
| `recordsDue` / `allDueRecords` | engine reader | `recordsDue`, `operationsLogCoverage` | none | none | reads log + orders | observation alerts | none | `src/farmbench/engine/operations-log.ts#recordsDue` | source-verified | Effective partial |
| `executeCommand` | public API | command executor | appends command row when invoked | none | `operationsLog[]` | none | none | `src/farmbench/engine/commands.ts#executeCommand` | source-verified | Intentionally unwired |

## Gate assessment

- **Executed:** pass - both machine paths are live; `executeCommand` is correctly
  documented as not being a completion path.
- **Effective:** partial. `allDueRecords` matches an unbound manual entry on
  action + target only, so one entry clears every completed order with the same
  operation on the same field (prior lead **M-38-1**, still open; see FS38-M1).
  The two readers also disagree: `autoLoggedEntries` ignores unbound entries, so
  `withAutoRecordedWorkOrders` can append a machine row for an order that
  `allDueRecords` already considers recorded.
- **Observable and recoverable:** pass - due rows are surfaced up to 12 at a time
  and coverage is a 0..100 percentage over the same 120-entry window.
- **Settled and durable:** pass - bounded and invariant-validated.
