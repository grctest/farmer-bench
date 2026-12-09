# Findings and fixes

Ranked by severity. Counts: Critical 0, High 0, Medium 1, Low 3.
Evidence classes: source-verified unless stated. Runtime: not re-probed.

---

## F02-1 (Medium, scope corrected): Operator-only active orders can never be preempted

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

Re-verified: `preemptQueuedOrder` still filters `order.machineId !== null` and passes only `machineId` (`src/farmbench/engine/scheduler/index.ts:1490-1508`); `preemptForHigherPriority` still accepts `operatorId` (`src/farmbench/engine/scheduler/work-orders.ts:1576-1585`) (source-verified).

Correction (truck sub-claim): truck-bound haul orders are **already** machine-bound. A truck is a machine (`isTruckMachine`, `src/farmbench/engine/scheduler/capacity.ts:219-231`) and haul/transport orders hold a truck slot through `order.machineId` (`boundTruckSlots`, `src/farmbench/engine/scheduler/index.ts:518-555`). So they are already eligible preemption candidates; only operator-only orders are missed. The original "truck id is not passed" sentence is invalidated.

Improved fix: in `preemptQueuedOrder`, build candidates from active orders that hold either a machine **or** an operator, and pass both held ids (`machineId: candidate.machineId`, `operatorId: candidate.operatorId`) into `preemptForHigherPriority`. Prefer candidates that hold the resource the incoming order actually lacks (capable machine, qualified operator) so a preemption is never wasted. Positive regression: a priority-0 hand-work (operator-only) active order is displaced when a priority-5 order cannot get an operator; a truck-only haul order is still displaceable via its truck `machineId`. Negative regression: equal-or-higher priority active orders are untouched and the displaced order re-queues with its `createdTick` intact (so its starvation age survives).

---

## F02-2 (Low, citation corrected): Enterprise identity defaults to field id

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

Re-verified: `enterpriseId: input.enterpriseId ?? input.fieldId` is still at `src/farmbench/engine/scheduler/work-orders.ts:608`; sort bucket key `order.enterpriseId ?? order.fieldId` at `:1489`; selection tie-break at `:1665-1666` (source-verified).

Correction (citation): `tools/registry/diversification.ts:655` is the `enterpriseId` input alias of `retire_enterprise`, not a work-order creation stamp. A current grep finds no caller that passes `enterpriseId` into `createWorkOrder` at all (`enterpriseId:` appears in source only at `work-orders.ts:608` and `observe-views.ts:3216`), so the defect is stronger than stated: *every* order, not most, gets `fieldId` as its enterprise id.

Improved fix: stamp `enterpriseId` in all six `createWorkOrder` call sites, not only tool handlers: `tools/registry-work-orders.ts:1098`, `tools/registry/scheduler.ts:826,964`, `engine/animal-enterprises.ts:801`, `engine/agronomy-field-weather.ts:237`, `engine/automation.ts:636`. Derive it from the producing subsystem (herd id for livestock, crop/field enterprise for field work, asset id for automation) and keep `fieldId` as the routing key. Add a contract test that every created order has a non-field `enterpriseId` when the producer is not field-scoped. Positive regression: two enterprises on one field rotate round-robin; negative regression: one enterprise across several fields is one fairness queue.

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

Re-verified: `const STARVATION_WAIT_TICKS = 40;` is private at `src/farmbench/engine/scheduler/work-orders.ts:1638`, consumed at `:1656`; `lat.md/scheduler.md` still never names the threshold or the starvation override in `#Scheduling loop` or `#Carry-over and resume` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Low): Preemption candidates ignore whether the freed machine can serve the incoming order

- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` (`:1490-1515`), `#runScheduler` preemption retry (`:1216-1289`), `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority` (`:1564-1604`)
- Why: `preemptQueuedOrder` sorts every active machine-bound order by priority and preempts the lowest one, without checking that the freed machine is in `capableMachineIds(incoming)` (or that its operator is qualified for the incoming operation). When the incoming order is blocked on a specific machine type, the first preemption can free an unusable machine; the retry (`:1238-1260`) still finds no capable machine, emits `CAPACITY_SHORTFALL` and `continue`s (`:1264-1289`), while the innocent active order has been re-queued, marked `stale` and unbound for nothing. `queueWorkOrder` preserves `createdTick` and progress, so this is churn rather than data loss, hence Low.
- Fix: filter preemption candidates to orders holding a resource the incoming order can actually use - `candidate.machineId` in `capableMachineIds(incoming)` (or `operatorQualifiedForOperation(state, candidate.operatorId, incoming.operation, incoming)`) - before sorting by priority. Positive regression: an incoming combine order preempts the combine-bound order, never a lower-priority tractor order. Negative regression: when no candidate holds a usable resource, nothing is preempted and the order stays queued with one `CAPACITY_SHORTFALL` notice.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F02-1 | Corrected | Core confirmed at `index.ts:1490-1508`; truck sub-claim invalidated (trucks bind via `machineId`); fix extended to pass both held ids |
| F02-2 | Corrected | Core confirmed at `work-orders.ts:608`; `diversification.ts:655` citation wrong; no caller stamps enterprise id; fix extended to all 7 creation sites |
| F02-3 | Confirmed | `STARVATION_WAIT_TICKS = 40` private at `work-orders.ts:1638`; undocumented in `lat.md/scheduler.md` |
| NEW-01 | New (Low) | Capability-blind preemption candidate selection churns active orders |

Confirmed 1, corrected 2, invalidated 0 (the truck sub-claim alone, folded into F02-1's correction), new 1. Runtime not re-probed (no dispatcher probe authorized).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ENERGY-STRUCT` - Energy/digester structures cannot be sold from a live site; retire pays resale once. Source: `tools/registry/structures.ts; tools/registry/diversification.ts`. Test: `tests/unit/engine/enh-energy-structure-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
