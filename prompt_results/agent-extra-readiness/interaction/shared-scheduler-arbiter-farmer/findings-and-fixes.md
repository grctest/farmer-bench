# Findings and fixes

Ranked by severity. Counts: Critical 0, High 0, Medium 1, Low 2.
Evidence classes: source-verified unless stated. Runtime: not re-probed.

---

## F02-1: Operator-only active orders can never be preempted (Medium)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder`, `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`
- Why: `preemptForHigherPriority` accepts `machineId` *or* `operatorId`
  (`work-orders.ts:1576-1585`), but the live caller filters candidates to
  `order.machineId !== null` and passes only `machineId`
  (`index.ts:1490-1508`). An active order holding only an operator (for example a
  hand-work order) cannot be displaced by a higher-priority order, so
  "preempts lower-priority active orders" is only half wired.
- Exact fix: in `preemptQueuedOrder`, also consider active candidates with
  `operatorId !== null` (and truck-bound haul orders), passing the held
  `operatorId`/truck id through to `preemptForHigherPriority`.
- Positive regression: an active operator-only order of priority 0 is displaced
  when a priority 5 queued order cannot get an operator.
- Negative regression: an equal-or-higher-priority active order is never
  displaced, and a preempted order returns to `queued` (not `paused`).

---

## F02-2: Enterprise identity defaults to field id (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`
  (line 608), `#sortWorkOrders` (line 1489), `#selectNextQueuedOrder` (lines 1665-1666)
- Why: `enterpriseId: input.enterpriseId ?? input.fieldId`. Only the
  diversification tool passes an explicit `enterpriseId`
  (`tools/registry/diversification.ts:655`), so fairness rotation and the
  starvation tie-break group orders by field, not by enterprise. Two enterprises
  working the same field collapse into one queue; one enterprise spread over
  many fields is split into many queues.
- Exact fix: stamp the owning enterprise at order creation in every work-order
  tool handler (or derive it from the operation/field's enterprise), and keep
  `fieldId` as a separate routing key.
- Positive regression: orders from two enterprises on one field rotate
  round-robin.
- Negative regression: a single enterprise with several fields is treated as one
  fairness queue.

---

## F02-3: Starvation threshold is undocumented (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#STARVATION_WAIT_TICKS`
- Why: the fairness override uses a private 40-tick constant (`:1638`) that does
  not appear in `lat.md/scheduler.md#Scheduling loop` or `#Carry-over and resume`.
  An operator cannot predict when the low-priority order will jump the queue.
- Exact fix: publish the threshold in `lat.md/scheduler.md` (and ideally expose
  it as a named exported constant with a comment), or make it part of the
  documented carry-over policy.
- Positive regression: docs state the wait threshold and the override behaviour.
- Negative regression: no behavioural change to dispatch.
