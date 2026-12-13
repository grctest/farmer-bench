# Stage 3 - Priority sort: is `sortWorkOrders` the live comparator and is it fair?

## Design intent

`lat.md/scheduler.md#Scheduling loop`: "Dispatch order comes from deterministic
`sortWorkOrders` priority."

## What the code does

`compareWorkOrderUrgency` (`src/farmbench/engine/scheduler/work-orders.ts:1494-1510`)
orders by:

1. `priority` descending,
2. absolute due day ascending (undated last),
3. `createdTick` ascending (age),
4. `id` ascending.

`sortWorkOrders` (`:1512-1556`) then re-buckets by priority (descending) and,
inside each priority band, interleaves orders round-robin across
`enterpriseId ?? fieldId` buckets in first-appearance order. So within a band a
single enterprise cannot monopolize the head of the queue.

Live callers:

- `src/farmbench/engine/scheduler/index.ts:764` - active orders before the
  progress loop (dispatch order when slots are scarce).
- `src/farmbench/engine/scheduler/index.ts:1648`, `:1683`, `:1786` - resume,
  zone-blocked resume and stale-machine handover paths.
- `src/farmbench/engine/scheduler/carry-over.ts:511` - `sortPausedOrdersForResume`,
  surfaced by `reorder_work_order`'s `resumeOrder` result
  (`src/farmbench/tools/registry/scheduler.ts:592`).

So the comparator the docs name is the comparator the live paths use.

## What works

- The comparator is total and deterministic (final id tiebreak).
- The enterprise round-robin is a real fairness layer inside a priority band, and
  it is exercised by the live scheduler.

## What is broken or missing

- **The fairness unit is the field, not the enterprise** (F1, high):
  `createWorkOrder` sets `enterpriseId: input.enterpriseId ?? input.fieldId`
  (`work-orders.ts:608`), and grep over every `createWorkOrder` caller
  (`tools/registry-work-orders.ts:1098`, `tools/registry/scheduler.ts:829`,
  `:967`, `engine/animal-enterprises.ts:781`, `engine/automation.ts:642`,
  `engine/agronomy-field-weather.ts:237`) shows none passes `enterpriseId`.
  `enterpriseId` is also not an accepted argument of any work-order tool
  (grep `enterpriseId` under `src/farmbench/tools` matches only
  `retire_enterprise` and the schema alias table). Multi-enterprise arbitration
  therefore degenerates to per-field arbitration.
- **Priority is uniformly zero at creation** (F2, medium): `priority:
  input.priority ?? 0` (`work-orders.ts:630`) and no creator supplies it. The
  only writers are `reorder_work_order` (`registry/scheduler.ts:572`) and the
  nightly overdue bump (`scheduler/index.ts:2348-2355`). The sort's priority key
  is live but rarely differentiated.
- **Post-sort re-bucketing loses due-date order across enterprises**: after
  round-robin, an enterprise with a much older due order can be placed behind a
  fresher order from another enterprise within the same priority band. Aging
  (stage 7) is the only compensation. This is a deliberate fairness trade-off,
  but it is undocumented (F3).

## How to fix

- Thread a real enterprise id into `CreateWorkOrderInput` from the creating tool
  (e.g. the field's enterprise assignment, or a validated `enterpriseId` arg),
  and include it in `WorkOrderObservation`.
- Let work-order creation accept a bounded integer `priority`.
- Document the actual comparator (priority, due, age, id, then enterprise
  round-robin) in `lat.md/scheduler.md#Scheduling loop`.

## Runtime status

Not re-probed.
