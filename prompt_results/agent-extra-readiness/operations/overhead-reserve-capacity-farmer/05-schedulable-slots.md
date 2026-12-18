# Stage 5 — Schedulable slots

Question: does `schedulableCrewSlots` enforce the machine/truck-slot cap on dispatch?

## Short answer (source-verified)

No. `capacity.ts#schedulableCrewSlots` (`:766-779`) takes only `(effectiveCrew: number,
reserveHoursPerDay: number)` and returns `effectiveCrew` when the reserve is 0, otherwise
`Math.max(1, effectiveCrew - 1)`. It has no `resources`, no machine count, no truck count and no
order bindings, so it cannot enforce a machine/truck bound even in principle. A caller grep finds
**no live caller** in `src/farmbench/engine` or `src/farmbench/tools`; it is only re-exported by
`public/engine.ts:806`, `public/engine-operations.ts:142` and listed in `api-manifest.json:960`.
`lat.md/scheduler.md#Capacity:47` names it as one of two helpers that "convert resources into
schedulable slots" and `lat.md/tests/unit-engine.md:4367` asserts "dispatch cannot bind more
operators than schedulableCrewSlots" — neither describes the live code. This is F2.

## Where the real caps live

- `capacity.ts#availableSlotsFor` (`:652-662`) = `max(0, min(resources.machines - usedMachines,
  crewSlots - usedOperators))`. Live callers: `scheduler/index.ts:1266-1271, 1346-1351` (auto
  dispatch), `capacity.ts#slotConstraint:941-946`, `governingConstraintForWorkOrder:981-986`,
  `capacityTruthView:1057-1062`.
- Truck slots are a separate bound: `scheduler/index.ts:798-799` seeds `truckSlotsInUse` from
  `boundTruckSlots(nonActiveOrders, state)` (helper at `:508`), `:833-836` stops an active truck
  order, `:1257-1262` stops a queued one; `truckSlots = effectiveResources.trucks ?? 1` (`:798`).
- Single-truck exclusivity is enforced at activation through the shared verdict:
  `machine-capability.ts#machineCapabilityVerdict:130-150` calls
  `capacity.ts#truckDoubleBookingRefusal:268-296` and returns `TRUCK_ALREADY_BOUND`; caller chain
  `registry-work-order-activation.ts#activateOperationWorkOrder:1017-1058` → verdict → refusal.
- Machine/operator exclusivity at activation: `boundMachineIds`/`boundOperatorIds` and
  `MACHINE_BUSY`/`OPERATOR_BUSY` (`registry-work-order-activation.ts:1017-1038`), with saturation
  queue at `:1042-1061`.

## Two parity problems

1. **Activation is catalog-blind.** `registry-work-order-activation.ts:155-158` re-derives
   `capacityResourcesForState(state, capacityResources)` with no catalog, while dispatch
   (`scheduler/index.ts:2292-2296`) and the tool (`registry/scheduler.ts:201-205`) pass
   `context?.catalog?.equipment`. A yard-only `construct` implement is excluded only when a
   catalog is supplied (`capacity.ts#isYardOnlyMachine:313-325`, used at `:372-379`), so the gate
   can count a machine slot dispatch will not honor. The dispatcher's `toolContext.capacityResources`
   is itself catalog-blind (`runner/dispatcher.ts:1537-1542`), though the tool re-derives with the
   catalog. Fix: pass `context.catalog.equipment` into `activateOperationWorkOrder` and use it for
   `effectiveResources` (the catalog is already passed for the verdict).
2. **Activation has no truck-fleet cap.** It checks only double-booking of the same truck, not
   `boundTruckSlots(...) >= resources.trucks`. With two grain trucks and three haul orders, the
   gate can bind all three if three generic machine slots exist; the next dispatch tick queues the
   third (`scheduler/index.ts:1257-1262`). Fix: add the fleet-slot check beside `:1042-1046` and
   return `QUEUED`/`phase_capacity` (or a distinct code, see stage 7).

## Fix for the dead helper

Delete `schedulableCrewSlots`, or rename it `crewSlotsAfterOverheadReserve`, mark it deprecated,
and add a comment that slot caps are `availableSlotsFor` + `boundTruckSlots`. Update
`lat.md/scheduler.md#Capacity` and the test description in `lat.md/tests/unit-engine.md` that
cite it. Wire `capacityTruthView.dispatchSlots` into `get_action_capacity` (and apply F4 first).

**Evidence:** source-verified by direct reads and a `src/` caller grep; no runtime probe.
