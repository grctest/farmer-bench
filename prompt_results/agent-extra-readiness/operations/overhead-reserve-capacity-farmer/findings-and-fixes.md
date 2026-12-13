# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F1 | Medium | `get_action_capacity` does not report net operator or truck slots |
| F2 | Low | `schedulableCrewSlots` has no dispatch caller and disagrees with `crewSlotsAfterReserves` |
| F3 | Low | `DEFAULT_CAPACITY_RESOURCES.crew/trucks` are never used by `capacityResourcesForState` |
| F4 | Low | `capacityTruthView.dispatchSlots` counts bound ids without dedupe |

Counts: Critical 0, High 0, Medium 1, Low 3.

---

## F1 - Capacity report omits live operator and truck bindings (Medium)

**Evidence.** `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:192`) reports `schedulableCrew: crewAfterReserve.slots` (`:295`) and `trucks: resources.trucks` (`:289`) but never subtracts bound operators or bound trucks; only machines are netted (`boundMachines`/`schedulableMachines`, `:220-232`, `:290-294`). Dispatch uses `availableSlotsFor(effectiveResources, usedMachineIds.size, usedOperatorIds.size, bookingCrewSlots)` (`engine/scheduler/index.ts:1253-1257`) and a separate truck gate `boundTruckSlots(workingOrders, state) >= truckSlots` (`:1242-1247`; initial `truckSlotsInUse` at `:804-805`). `availableSlotsFor` is `max(0, min(machines - usedMachines, crewSlots - usedOperators))` (`engine/scheduler/capacity.ts:668-683`).

**Impact.** With one hand already bound, the tool still reports one schedulable crew slot while dispatch has zero; with the owned truck bound, the tool shows `trucks: 1` while truck work queues. The agent over-commits orders and sees them queue as `phase_capacity`.

**Fix.** In `get_action_capacity`, compute `usedOperators = boundOperatorIds(state.workOrders).length`, `usedTrucks = boundTruckSlots(state.workOrders, state)`, then publish `dispatchSlots: availableSlotsFor(resources, boundMachines.size, usedOperators, crewAfterReserve.slots)`, `boundTrucks`, `truckSlotsFree: max(0, resources.trucks - usedTrucks)`.

## F2 - Two slot helpers, one dispatch truth (Low)

**Evidence.** `schedulableCrewSlots` (`engine/scheduler/capacity.ts:700-713`) returns `max(1, effectiveCrew - 1)` under a positive reserve. Its only references are barrel exports (`public/engine.ts:803`, `public/engine-operations.ts:142`); dispatch uses `crewSlotsAfterReserves` (`index.ts:735`), which keeps all crew slots while hours remain (`capacity.ts:685-693`). `lat.md/scheduler.md#Capacity` still presents `schedulableCrewSlots` as the slot conversion.

**Impact.** External callers and readers get a different bound than the engine applies; it is advisory-only.

**Fix.** Remove it or implement it as `crewSlotsAfterReserves(...).slots` combined with `availableSlotsFor`.

## F3 - Defaults are not a baseline for crew or trucks (Low)

**Evidence.** `capacityResourcesForState` (`capacity.ts:362-433`) sets `crew: 1 + employed` and `trucks: serviceableTrucks` unconditionally; only `machines` reads `base` (`:412-414`). `DEFAULT_CAPACITY_RESOURCES = { crew: 2, machines: 1, trucks: 1 }` (`:86-90`) and the interface comment at `:79-85` describe a baseline.

**Impact.** Documentation drift; no wrong behaviour (a no-truck farm correctly gets zero truck slots).

**Fix.** Correct the comment/docs, or read `base.crew`/`base.trucks` when the state has no people/fleet.

## F4 - `dispatchSlots` counts non-unique bound ids (Low)

**Evidence.** `capacityTruthView` passes `boundMachineIds(state.workOrders).length` and `boundOperatorIds(state.workOrders).length` (`capacity.ts:1003-1008`) into `availableSlotsFor`. The id arrays are not deduplicated (`engine/scheduler/work-orders.ts:1761-1785`), while dispatch builds Sets before counting (`index.ts:1267-1270`).

**Impact.** If two orders ever hold the same machine/operator id, the readout reports fewer free slots than dispatch. Defensive inconsistency only.

**Fix.** Wrap both in `new Set(...)` in `capacityTruthView`.
