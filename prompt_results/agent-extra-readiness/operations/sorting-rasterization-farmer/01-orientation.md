# Stage 1 — Orientation

**Question:** does the agent see queued orders, priorities, coverage `cellM` and per-zone
progress before a scheduling pass?

## Design intent

`lat.md/scheduler.md#Work orders` says a work order tracks operation, field/zone, progress,
status and resume conditions; `lat.md/tools.md#Observations` says `buildObservation` projects
work orders into the agent view. `lat.md/scheduler.md#Scheduling loop` says dispatch order comes
from deterministic `sortWorkOrders`, so an agent needs the sort inputs to anticipate it.

## What works — source-verified

- **Live read path — priorities, `cellM`, zones, runs.** `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  registers `get_work_orders` (`phase: '*'`, `readOnly: true`, order 3) whose `invoke` returns
  `optionalPage(state, input, state.workOrders)`. `optionalPage` (observe.ts:131) returns the raw
  `state.workOrders` rows when no paging is requested. Those rows are `WorkOrderState`, which
  carries `priority`, `dueDay`/`dueYearIndex`, `createdTick`, `zones`, `zoneProgress`,
  `coverage.cellM`, `coverage.doneRuns`, `coverage.doneAcres`, `coverage.maskDetail`, `stale` and
  bindings — exactly the inputs the persona needs before a pass.
  Live caller chain: dispatcher → `findTool('get_work_orders')` → handler → raw state rows. No
  projection strips `coverage` from this tool's data in `src/farmbench/runner/dispatcher.ts`
  (the `get_observation` special case at :1644 applies only to that tool).
- **Live observation slice — cap reason without cells.** `src/farmbench/engine/observe-views.ts#workOrderCoverageSlice`
  (:2077) calls `workOrderCoverageNote(order)` and spreads `{ coverageNote }` into each
  `WorkOrderObservation` (:4856 region). `WorkOrderObservation` (`observe.ts:1949`) declares
  `coverageNote?: WorkOrderCoverageNote`, plus `priority`, `dueDay`, `createdTick`, `zoneProgress`,
  `doneAcres`, `committedZones`, `stale`.
- **Cap-vs-resolution distinction is durable.** `work-orders.ts#workOrderCoverageNote` (:1426)
  maps persisted `maskDetail` to `{ mapState: full|simplified|unavailable|unknown, reason?:
  run-cap|cell-cap|unsupported-resolution, capValue? }`. So `coverageNote.reason` tells the agent
  a cap — not `cellM` — forced permille bands, and `capValue` publishes 512 or 100000.
- **Starvation inputs are now published** (see "Resolved since prior audit" in
  `findings-and-fixes.md`): `observe-views.ts:4836` adds `fairness: { waitTicks,
  starvationWaitTicks, longestWaiting }` for queued orders using `queueWaitTicks`,
  `STARVATION_WAIT_TICKS` and `longestWaitingQueued`.
- **Priority is agent-settable.** `tools/registry/scheduler.ts#schedulerToolEntries` registers
  `reorder_work_order` (order 15, `M/A/E`) → `carry-over.ts#reorderWorkOrder`, so the persona can
  create orders and set several priorities. Coverage `cellM` is accepted at creation
  (`registry-work-orders.ts:565,710,1212,1285` → `createWorkOrder` :634 `cellM: input.cellM ?? 10`).

## Gaps

- **No computed dispatch rank.** No tool or observation publishes the rank that
  `sortWorkOrders` will assign; an agent must reimplement `compareWorkOrderUrgency` and the
  per-priority enterprise round-robin to predict which queued order runs first. `fairness`
  explains *starvation*, not the deterministic urgency/enterprise ordering.
- `get_work_orders` returns internal record shapes verbatim (a broad surface); the narrower
  `WorkOrderObservation` omits `doneRuns` and `cellM`, so a consumer of only `get_observation`
  cannot see the actual runs.

## Fix

- Add `dispatchRank` (and the resolved `enterpriseId` bucket cursor) to the queued-order slice in
  `src/farmbench/engine/observe-views.ts#workOrders` (~:4823) by calling `sortWorkOrders` once on
  the non-terminal queue and indexing the result; keep it advisory (`basis: 'advisory-projection'`).
- Optionally add `coverageCellM` and a bounded `doneRunCount` to `WorkOrderObservation` so the
  cap story is visible without paging raw `get_work_orders` rows.

## Evidence

source-verified (symbol + live-caller chains above). No runtime probe was run.
