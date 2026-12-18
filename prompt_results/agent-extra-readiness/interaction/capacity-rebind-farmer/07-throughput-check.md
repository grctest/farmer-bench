# Stage 7 — Throughput check

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

Question: do more orders actually dispatch and settle after a purchase, or is a
larger displayed slot count cosmetic?

## What works

- **Dispatch consults the same live resources.** In
  `src/farmbench/engine/scheduler/index.ts#runScheduler`, the booking budget is
  `bookingCrewSlots = crewHoursBudget > 0 ? crewAfterReserve.slots : 0`
  (`index.ts:708-716`) and each candidate order is gated by
  `availableSlotsFor(effectiveResources, usedMachines, usedOperators, bookingCrewSlots)`
  (`index.ts:1264-1271`; also `:1346-1350` on the second pass), where
  `effectiveResources = capacityResourcesForState(...)` (`index.ts:676-680`).
- **Real binding follows the slot count.** A free capable machine is chosen from
  `capableMachineIds(order)` (`index.ts:1272-1274`) and a qualified operator from
  `operatorIds` through `operatorQualifiedForOperation`
  (`index.ts:1279-1294`); unavailable hands are refused at that point.
- **Truck work is capacity-bound, not displayed.** `isTruckOperation` orders
  dispatch only while `boundTruckSlots(workingOrders, state) < truckSlots`
  (`index.ts:1254-1262`, `truckSlots` at `:798`), and resume obeys the same gate
  (`:1729, 1784-1792`).
- **Activation agrees with dispatch.** `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  derives `effectiveResources` (`:155`), then uses `resolveOverheadReserveHours`
  and `crewSlotsAfterReserves` (`:1007-1013`) and only declares crew saturated
  when the schedulable budget is positive (`:1044-1045`). This is the documented
  "crop-work tools bind a runnable machine/operator or queue work" seam
  (`lat.md/scheduler.md#Crew capacity caveat`).
- **Work that is dispatched settles.** Completed orders are recorded through
  `recordCompletedWorkOrder` and costed (fuel/wear ledger) in
  `src/farmbench/engine/scheduler/index.ts:2537-2560`, so dispatch is not a
  notice-only result.

## What is broken or missing

- **Slots ≠ completions, and no funnel is published (finding M1).** An order can
  bind and then pause on trafficability, fuel or capability (`index.ts:1250-1319`),
  so a larger slot count does not by itself prove more settled work. The agent has
  no per-phase `slotsAvailable → slotsBound → ordersCompleted →
  ordersSkippedByGate{reason}` signal. `capacityTruthView.dispatchSlots`
  (`capacity.ts:1031, 1057-1062`) already computes the binding truth, but no tool
  exposes it.
- **The engine's own explanation of a bound order is unreachable (finding M1).**
  `capacity.ts#governingConstraintForWorkOrder` (`:968-1013`) and
  `capacityTruthView`'s `governingConstraint` (`:1064-1082`) are published with no
  live caller; `lat.md/scheduler.md:55` claims "The UI reads the label; it never
  recomputes it," but grep across `src/**/*.{ts,tsx}` and `*.astro` finds only
  test callers.
- **Crew-slot overstatement (finding M3).** The slot budget is set from
  `crew = 1 + employed` at pass start; a hand who becomes ill/injured/exhausted is
  refused at assignment (`index.ts:1283-1290`), so a reported slot can go unused.

## Fix

- Wire `capacityTruthView(state, context?.catalog?.equipment, orderReadout)` into
  `get_action_capacity` and publish `dispatchSlots` plus a per-phase dispatched/
  settled/skipped funnel (`src/farmbench/tools/registry/scheduler.ts:265-334`,
  `src/farmbench/engine/scheduler/index.ts:2528-2560`).
- Either expose `governingConstraint` through the tool/UI or correct
  `lat.md/scheduler.md:55` so it does not claim a live UI consumer that does not
  exist.
- Publish `unavailableCrew` with reasons next to `schedulableCrew`
  (`src/farmbench/tools/registry/scheduler.ts:297`).
