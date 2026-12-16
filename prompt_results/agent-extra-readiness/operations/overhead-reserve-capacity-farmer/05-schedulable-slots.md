# Stage 5 — Schedulable slots

Question: does `schedulableCrewSlots` enforce the machine/truck-slot cap on dispatch?

## What works

- **source-verified** machine exclusivity is enforced at binding: `MACHINE_BUSY` for a machine or
  attachment held by another order (`registry-work-order-activation.ts:1029-1040`), and crew
  saturation queues the order (`:1040-1065`).
- **source-verified** truck slots are enforced in the scheduler dispatch:
  `boundTruckSlots(workingOrders, state) >= truckSlots` keeps a haul order from dispatching
  (`scheduler/index.ts:1261-1266`), with the same check at `:1735,1795`.
- **source-verified** the scheduler's own pass uses `phaseCapacity` + `crewSlotsAfterReserves`
  (`scheduler/index.ts:708-711`), so the reserve bounds the hours it works.

## Gaps

- **Confirmed suspected seam.** `capacity.ts#schedulableCrewSlots` (:759-772) does not touch
  machines or trucks at all; it only maps `(effectiveCrew, reserve)` to `effectiveCrew` or
  `max(1, crew-1)`. The real machine/truck caps live in the activation/dispatch code, so the
  function's name and doc ("Crew slots schedulable under the overhead reserve alone") overstate
  what it guarantees, and no internal caller uses it.

## Fix

- Rename it to `crewSlotsAfterOverheadReserve` (matching what it computes) and keep the real cap
  in the activation gate, or implement the slot cap here and call it from the gate.
