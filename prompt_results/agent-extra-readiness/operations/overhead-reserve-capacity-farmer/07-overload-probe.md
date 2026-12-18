# Stage 7 — Overload probe

Question: with more orders than slots, does the scheduler queue rather than over-bind?

**Probe status:** the fixed-seed dispatcher/script probe was **skipped** (operator instruction);
runtime behavior was not re-probed and no tests were run. The answer below is a static trace of
the live code path, not an executed observation.

## Static chain that queues (source-verified)

1. **Booking gate.** `registry-work-order-activation.ts#activateOperationWorkOrder:1017-1061`
   refuses a machine or attachment already held (`MACHINE_BUSY`, `:1017-1035`), an operator already
   held (`OPERATOR_BUSY`, `:1036-1038`), and queues with `queueWorkOrder(order,
   'phase_capacity')` when `boundMachineIds(otherOrders).length >= effectiveResources.machines`
   or (`schedulableCrew > 0` and bound operators reach the reserve-adjusted slots)
   (`:1042-1046`). The queue result is a real state mutation: `workOrders[index] = queued` at
   `:1048-1054`. Caller chain: `registry/scheduler.ts#activate_work_order:442-450` →
   `activateOperationWorkOrder` → the checks above.
2. **Same-truck refusal.** `machine-capability.ts#machineCapabilityVerdict:130-150` calls
   `capacity.ts#truckDoubleBookingRefusal:268-296` for `TRUCK_OPERATIONS`, returning
   `TRUCK_ALREADY_BOUND` with `enablingTool: 'get_action_capacity'`. Caller chain:
   `activateOperationWorkOrder` → verdict at `:1017-1058`.
3. **Dispatch loop.** `scheduler/index.ts#runScheduler` seeds
   `availableSlots = min(machines - usedMachines, bookingCrewSlots - usedOperators)` (`:782-788`)
   and `truckSlotsInUse` (`:798-799`). Any active order that cannot get a slot, shares a bound
   machine/operator, or finds no free truck is requeued with `phase_capacity` (`:824-837`); queued
   orders that still find no slot/preemption remain queued and emit a once-per-order
   `CAPACITY_SHORTFALL` notice with `enablingTool: 'hire_contractor'` (`:1378-1401`).
4. **Hours, not just slots.** `remainingCrewHours` starts from the reserve-adjusted
   `crewHoursBudget` (`:803`), is decremented at `:1193`, and caps each order's worked hours at
   `:838-841`. Over-booking therefore cannot make dispatch work more hours than the reserve
   allows.
5. **Preemption and recovery.** `preemptQueuedOrder` (`:1309-1375`) can displace a lower-priority
   active order; carrying/resume rules are in `work-orders.ts#selectNextQueuedOrder` and
   `carry-over.ts`. This matches `lat.md/scheduler.md#Scheduling loop`.

## What is still wrong for an agent

- The overload result at `registry-work-order-activation.ts:1053-1060` is enveloped as `code:
  'OK'` with `queuedReason: 'phase_capacity'`. An agent keying only on success code believes the
  work started; only `workOrderStatus`/`queuedReason` reveal the queue. This is a usability defect
  (caveat, not one of the counted findings) and the same code path is what F1's optimistic report
  leads the agent into.
- The queue is not bounded by a per-phase count: an unserved queued order survives until the
  stale-pause/overdue TTL (`carry-over.ts#AUTO_CANCEL_PAUSED_DAYS`) or is dispatched later, so
  "overload" can silently become a late-season cancellation unless the agent watches
  `get_work_orders`.
- Activation's catalog-blind resource derivation and missing truck-fleet cap (stage 5) let the
  gate bind a slot dispatch will not honor, so the late `phase_capacity` queue in step 3 is the
  observable failure mode of an F1 mis-read.

## Fix

Change the activation queue return to a distinct `QUEUED` code with `queuedReason`, `enablingTool`
and an estimated dispatch phase, and fix the report (F1) and activation parity (stage 5) so the
agent never books the last slot twice. Keep the dispatch caps as they are — they are correct.

**Evidence:** source-verified; no dispatcher probe executed (per instruction).
