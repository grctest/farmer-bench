# Findings and fixes - overhead-reserve capacity farmer

Ranked by severity. No runtime probe was run.

## F11-1 - Peak-season multiplier never reaches the live overhead reserve (Medium)

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` (488-519, `phase = 'field'`), `#resolveOverheadReserveHours` (680-699, calls it with no phase); `src/farmbench/engine/upkeep.ts#overheadReserveHours` (84-103), `#PEAK_PHASE_MULTIPLIER` (63), `#PEAK_UPKEEP_PHASES` (66-70).
- **Live-caller chain:** `resolveOverheadReserveHours` -> `overheadReserveHoursForState(state)` -> `overheadReserveHours({ phase: 'field', ... })`; callers `engine/scheduler/index.ts` (758) and `tools/registry/scheduler.ts#get_action_capacity` (213, 284).
- **Why:** `PEAK_UPKEEP_PHASES` are season phases (`planting`, `harvest`, `calving`), but every live caller uses the default `'field'`, so the 1.5x multiplier documented in `lat.md/machinery-labor.md#Hiring, morale, and comp` never applies. The reserve is under-charged exactly when spare hours are scarcest.
- **Exact fix:** Derive the season phase from state (for example from the crop calendar / active operations) and pass it: `overheadReserveHoursForState(state, seasonPhaseForState(state))`, or thread a `phase` argument through `resolveOverheadReserveHours`. If the intent is a flat daily reserve, remove `PEAK_PHASE_MULTIPLIER` from the docs and from the helper's contract.
- **Positive regression scenario:** in a planting-season state, `get_action_capacity().overheadReserveHours` equals 1.5x the off-peak reserve for the same headcount/assets/livestock.
- **Negative regression scenario:** outside planting/harvest/calving the reserve is unchanged and dispatch capacity is identical to today.

## F11-2 - `schedulableCrewSlots` is published with no live caller (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (635-648).
- **Live-caller chain:** exported from `public/engine.ts` (797) and `public/engine-operations.ts` (142) only; dispatch uses `crewSlotsAfterReserves` (`engine/scheduler/index.ts`, 759-766).
- **Why:** The docs list it as the slot converter, but nothing in the engine calls it. Its own comment says new callers should use `crewSlotsAfterReserves`.
- **Exact fix:** Either route a live consumer through it, or deprecate it (mark `@deprecated`, keep the export for compatibility) and update `lat.md/scheduler.md#Capacity` to name `crewSlotsAfterReserves` as the live helper.
- **Positive regression scenario:** a caller that needs only the reserve (no roster) gets the same slot count as `crewSlotsAfterReserves` on a state with no rostered duties.
- **Negative regression scenario:** dispatch behavior is unchanged after deprecation.

## F11-3 - `get_action_capacity` has no schedulable truck-slot report (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (289-295); `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` (249-285), `#TRUCK_DOUBLE_BOOKING_CODE` (240).
- **Live-caller chain:** `get_action_capacity` reports `trucks: resources.trucks` and `schedulableMachines`; dispatch bounds truck work at `truckSlots = effectiveResources.trucks` (`engine/scheduler/index.ts`, 1116); explicit binds can be refused with `TRUCK_ALREADY_BOUND`.
- **Why:** The agent sees the fleet size and bound machines but not how many trucks remain free, so it can commit a haul it cannot bind.
- **Exact fix:** Add `schedulableTrucks: max(0, resources.trucks - boundTruckCount)` and `boundTrucks` to the payload, derived from active orders with truck machine ids (the same predicate as `isTruckMachine`).
- **Positive regression scenario:** with one truck bound, `get_action_capacity` reports `trucks: 1, boundTrucks: 1, schedulableTrucks: 0` before the agent tries a second haul.
- **Negative regression scenario:** with no trucks bound, values are `boundTrucks: 0, schedulableTrucks: resources.trucks` and existing fields are unchanged.

## F11-4 - `DEFAULT_CAPACITY_RESOURCES.trucks` is unused for stateful callers (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` (78-82), `#capacityResourcesForState` (381).
- **Live-caller chain:** `createSession` (`dispatcher.ts`, 380) -> `capacityResourcesForState(state, base)` -> `trucks: serviceableTrucks`.
- **Why:** `trucks` is always overwritten by the serviceable fleet count, so the default's `trucks: 1` only matters to callers with no state. That is consistent with the docs' "fallback, never a floor", but the constant is described as a shared default.
- **Exact fix:** Document the field as no-state fallback only, or split a `STATELESS_CAPACITY_RESOURCES` from live derivation.
- **Positive regression scenario:** a stateless caller still receives 1 truck.
- **Negative regression scenario:** a farm with no serviceable truck still receives 0 truck hours.
