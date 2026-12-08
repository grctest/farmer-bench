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
- **Re-verified:** `capacity.ts:488-519` still defaults `phase = 'field'`; `resolveOverheadReserveHours` (`:680-699`) and `registry/scheduler.ts:284` still pass no season phase; `upkeep.ts:63-70,84-103` still gates the 1.5x on `planting|harvest|calving`, and `lat.md/machinery-labor.md:65` still advertises the multiplier. (source-verified)

## F11-2 - `schedulableCrewSlots` is published with no live caller (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (635-648).
- **Live-caller chain:** exported from `public/engine.ts` (797) and `public/engine-operations.ts` (142) only; dispatch uses `crewSlotsAfterReserves` (`engine/scheduler/index.ts`, 759-766).
- **Why:** The docs list it as the slot converter, but nothing in the engine calls it. Its own comment says new callers should use `crewSlotsAfterReserves`.
- **Exact fix:** Either route a live consumer through it, or deprecate it (mark `@deprecated`, keep the export for compatibility) and update `lat.md/scheduler.md#Capacity` to name `crewSlotsAfterReserves` as the live helper.
- **Positive regression scenario:** a caller that needs only the reserve (no roster) gets the same slot count as `crewSlotsAfterReserves` on a state with no rostered duties.
- **Negative regression scenario:** dispatch behavior is unchanged after deprecation.
- **Re-verified:** no caller in `src/farmbench`; only the barrels (`public/engine.ts:797`, `public/engine-operations.ts:142`) and `api-manifest.json:944`. (source-verified)

## F11-3 - `get_action_capacity` has no schedulable truck-slot report (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (289-295); `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal` (249-285), `#TRUCK_DOUBLE_BOOKING_CODE` (240).
- **Live-caller chain:** `get_action_capacity` reports `trucks: resources.trucks` and `schedulableMachines`; dispatch bounds truck work at `truckSlots = effectiveResources.trucks` (`engine/scheduler/index.ts`, 1116); explicit binds can be refused with `TRUCK_ALREADY_BOUND`.
- **Why:** The agent sees the fleet size and bound machines but not how many trucks remain free, so it can commit a haul it cannot bind.
- **Exact fix:** Add `schedulableTrucks: max(0, resources.trucks - boundTruckCount)` and `boundTrucks` to the payload, derived from active orders with truck machine ids (the same predicate as `isTruckMachine`).
- **Improved fix:** Do not re-derive the count from "active orders with truck machine ids" - that misses two live cases. Reuse the exported `boundTruckSlots(state.workOrders, state)` (`engine/scheduler/index.ts:518-555`), which counts haul/transport orders in `reserved`, `active`, `paused_weather`, `paused_operator` and `paused_zone_blocked`, treats a null `machineId` as truck-bound, and uses `isTruckMachine` for a bound machine. The dispatch paths consume it at `index.ts:1166` and `:1608`, so the report and the gate would share one authority. Regression collision: this edits the same `get_action_capacity` payload as NEW-01; land both fields in one patch.
- **Positive regression scenario:** with one truck bound, `get_action_capacity` reports `trucks: 1, boundTrucks: 1, schedulableTrucks: 0` before the agent tries a second haul. A `paused_weather` haul also counts as bound.
- **Negative regression scenario:** with no trucks bound, values are `boundTrucks: 0, schedulableTrucks: resources.trucks` and existing fields are unchanged. A non-truck machine on a haul does not consume a truck slot.

## F11-4 (Low, corrected) - `DEFAULT_CAPACITY_RESOURCES.trucks` is unused for stateful callers

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` (78-82), `#capacityResourcesForState` (381).
- **Live-caller chain:** `createSession` (`dispatcher.ts`, 380) -> `capacityResourcesForState(state, base)` -> `trucks: serviceableTrucks`.
- **Why (corrected):** `trucks` is overwritten unconditionally by `serviceableTrucks` (`capacity.ts:381`), including for stateless callers - an empty state yields 0. So `DEFAULT_CAPACITY_RESOURCES.trucks` is dead on every path through `capacityResourcesForState`, not just stateful ones; it survives only for a caller that invokes `phaseCapacity` directly with the constant. Unlike `machines` (`:374-377`), there is no no-fleet fallback branch for trucks.
- **Exact fix:** Either delete `trucks` from the shared default, mirror the machines no-fleet fallback (`state.machinery.machines.length > 0 ? serviceableTrucks : base.trucks`), or document the field as `phaseCapacity`-only. If the fallback is chosen, gate on "owns no truck", never on "no serviceable truck", so a grounded/out-of-service truck still yields 0 slots (the docs' "never a floor" rule).
- **Positive regression scenario (corrected):** a direct `phaseCapacity(clock, DEFAULT_CAPACITY_RESOURCES)` caller still receives truck hours for 1 truck; under the fallback variant a farm that owns no truck receives 1.
- **Negative regression scenario:** a farm whose only truck is out of service still receives 0 truck hours - no phantom slot from the default.

## New findings (enhancement pass)

## NEW-01 - `get_action_capacity` omits the bound-operator count, so the dispatch slot bound cannot be reconstructed
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (`:221-233`, payload `:263-296`); `src/farmbench/engine/scheduler/index.ts:767-773`; `src/farmbench/engine/scheduler/work-orders.ts#boundOperatorIds` (`:1704-1714`)
- **Why:** Dispatch binds at `availableSlots = min(machines - boundMachines, bookingCrewSlots - boundOperators)`. The tool publishes `machines`, `boundMachines`, `schedulableMachines` and `schedulableCrew` (= `bookingCrewSlots`) but never `boundOperators`, so an agent cannot see when the crew side, rather than the machine side, is the binding limit. It may queue work believing machines are scarce when operators are.
- **Exact fix:** Add `boundOperators` (from `boundOperatorIds(state.workOrders).length`, the same predicate dispatch uses) and a combined `schedulableSlots: max(0, min(resources.machines - boundMachines, crewAfterReserve.slots - boundOperators))`. Land it with F11-3 in the same payload patch.
- **Regression scenario (positive):** with two crew both bound, the tool reports `boundOperators: 2, schedulableSlots: 0` even though `schedulableMachines > 0`.
- **Regression scenario (negative):** with no bound operators, `schedulableSlots` equals `min(schedulableMachines, schedulableCrew)` and existing fields are unchanged.

## Enhancement pass summary
- **Verdict:** Partially functional -> Partially functional (unchanged).
- **Confirmed:** F11-1, F11-2, F11-3 (with an improved fix).
- **Corrected:** F11-4 (Low; the default is dead for stateless callers too, and the original positive regression was wrong).
- **Invalidated:** none.
- **New:** NEW-01 (Low).
- **Runtime:** not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).
