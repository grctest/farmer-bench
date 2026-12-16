# Stage 7 - Throughput check

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Dispatch consults live resources: remaining slots come from
  `availableSlotsFor(effectiveResources, usedMachines, usedOperators,
  bookingCrewSlots)` in `src/farmbench/engine/scheduler/index.ts`
  (index.ts:1270-1277), and an order is bound only when a capable machine and a
  qualified operator are both free (index.ts:1278-1313).
- Truck operations are gated by `boundTruckSlots(...) >= truckSlots`
  (index.ts:1263-1268), so truck capacity is consumed, not displayed.
- A zero productive-hours reserve cannot queue an otherwise free machine/
  operator as `phase_capacity`
  (`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`).

## What is broken or missing

- More slots do not necessarily mean more *completed* work: an order can bind
  and then stall on fuel, trafficability, or capability (index.ts:1252-1319),
  so "dispatched" and "settled" differ. The agent has no per-slot funnel
  (dispatched → active → completed) to see where expansion is wasted.
- Booking crew slots are derived from `resources.crew` at the start of the
  pass; a worker becoming unavailable mid-pass is caught at assignment
  (`operatorQualifiedForOperation`) rather than by the slot count.

## Fix

- Publish a per-phase funnel (`slotsAvailable`, `slotsBound`, `ordersCompleted`,
  `ordersSkippedByGate{reason}`) in the capacity readout so throughput effects
  of a purchase are attributable.
