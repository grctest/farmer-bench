# Stage 3 — Gap closure

**Intended behavior.** Completed recordable work with no matching entry should appear as a gap (`recordsDue`), feed a briefing alert (`operationsLogAlerts`), and be closable by `file_log_entry` before an inspection samples it. Design intent is in `lat.md/compliance-trade.md#Records and logbooks` (which names `fileOperationsLog`, `recordsDue`, `operationsLogCoverage`, `operationsLogAlerts`, and `executeCommand`) and `lat.md/tools.md#Observations`.

## What works now

- Gap detection is live: `allDueRecords` (`src/farmbench/engine/operations-log.ts:119`) walks `state.workOrders`, selects `complete` orders whose operation is in `RECORDABLE_OPERATIONS = ['plant','spray','fertilize','harvest','till']` (`:17-23`), and treats a missing `action === operation && targetId === fieldId` entry as due (`:129-139`).
- Seed-1 probe: `plant_field` created and completed `WO-001` on `F-001` in one day; `get_records_status` then reported `coveragePct: 0` and `due: [{workOrderId:'WO-001', action:'plant', targetId:'F-001'}]`. After `file_log_entry {action:'plant', targetId:'F-001'}` the same tool reported `coveragePct: 100` and `due: []`. This is real state mutation, not a notice.
- `operationsLogCoverage` (`:150`) is a bounded 0..100 score, and `operationsLogAlerts` (`:165`) emits a medium-severity `event` alert per due record; both are consumed by `get_records_status` and `buildObservation` (`src/farmbench/engine/observe.ts:914`).
- `recordsDue` is capped at `MAX_DUE_RECORD_ALERTS = 12` (`:15`, `:145-147`), and the tool applies a further `limit` (default 12, clamped to 50) at `src/farmbench/tools/registry/records.ts:60-67`.

## What is broken or missing now

- **RL-1 (High, still-open): completion emits no automatic record.** `src/farmbench/engine/commands.ts` is marked `@intentional-unwired` at `:1`; `executeCommand` (`:56`) does append a `filedByAgent: false` entry at `:72-80`, but its only callers are public barrels. `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1053`) does not call `appendOperationsLogEntry`. Probe evidence: after `WO-001` completed, `operationsLog` was still empty and the gap was `due`. The same defect is tracked as `CE-6` in `agent-readiness-v3/certified-organic-ecosystem-farmer/findings-and-fixes.md:45` and remains open.
- **The gap matcher is time- and order-blind.** `allDueRecords` compares only `action` and `targetId` (`src/farmbench/engine/operations-log.ts:129-131`). A single entry filed on day 1 closes every later `plant` work order on the same field, and coverage can sit at 100 forever without new evidence. The entry carries no `workOrderId` (stage 2).
- **Scope is narrow.** Only five operations are recordable (`src/farmbench/engine/operations-log.ts:17`), so completed `irrigate_run`, `weed`, `bale_straw`, `haul`, and livestock work never produce a records gap even though they are work orders.
- **RL-2 interaction:** because verification only inspects `loggedActions` when an operations-log seam exists (stage 5), an agent that closes no gaps at all is never sampled for a missing record; only a partial logger is.

## Exact fixes

1. In `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` (`:1053`), when `RECORDABLE_OPERATIONS.includes(order.operation)`, call `appendOperationsLogEntry` (or `executeCommand`) with `action: order.operation`, `targetId: order.fieldId`, `workOrderId: order.id`, `filedByAgent: false`, and a deterministic id `LOG-<year>-<day>-WO-<order.id>`. Keep `filedByAgent: true` exclusively for `file_log_entry`.
2. Change `allDueRecords` (`src/farmbench/engine/operations-log.ts:129`) to match on `entry.workOrderId === order.id` when present, falling back to `action` + `targetId` + `entry.day >= completion day` for legacy entries. This prevents one entry from closing an unbounded series of future orders.
3. Widen `RECORDABLE_OPERATIONS` (`:17`) to the work-order operations the agent can actually complete (at minimum `irrigate_run`, `weed`, `bale_straw`, `haul`), with tests for each.
4. Add a unit assertion that every completed recordable order has exactly one matching entry unless the farmer explicitly waived it; put it beside `assertOperationsLogState` (`src/farmbench/engine/state/invariants-extra.ts:1372`) or in a dedicated test.
