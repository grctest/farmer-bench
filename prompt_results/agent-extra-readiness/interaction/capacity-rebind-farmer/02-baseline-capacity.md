# 02 Baseline capacity — live derivation from state

**Verdict:** works. `capacityResourcesForState` recomputes from live payroll and serviceable fleet state on every call, not from a cached constant. Several callers omit the equipment catalog, producing small count drift for yard-only kit.

**Evidence:** `source-verified`, `runtime-probed` (`probe-01`, `probe-03`).

## Source trace

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (line 350):

- accepted hands: `state.labour?.workers.filter(w => w.employed)` → `crew = 1 + employed` (line 396). The owner is always one hand.
- `bindableCrew = 1 + hired.filter(w => workerAvailable(w, w.shiftHours))` (line 399) — available by fatigue/illness/leave, not by operation qualification.
- `effectiveCrewHoursFactor` scales hired hands by onboarding ramp and by the day's vague-instruction audit share (lines 360-372).
- fleet: `state.machinery.machines.filter(...)` requiring condition > 0, not out of service, not laid up for the year, delivered by today; if a catalog is supplied, construct-only rows are excluded (`isYardOnlyMachine`, line 320).
- `machines = fleet.length > 0 ? serviceable.length - grounded : base.machines` (line 404). `groundedMachineCountForState` filters grounded units.
- `trucks = serviceableTrucks` — only machines whose `equipmentId` starts with `grain_truck` (`isTruckMachine`, line 229).
- `nightLights = nightLightsForState(state)` — installed lighting control with condition > 0.
- fatigue/slip/sleep readouts from `state.extendedSystems.wellbeing`.

`lat.md/scheduler.md#Capacity` (line 43) describes this exactly. No module-level cache or session snapshot holds these counts.

## Live caller chain

- Scheduler tick: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (lines 2309-2323) recomputes `capacityResourcesForState(state, options.resources, options.equipment)` and `phaseCapacity(completedClock, resources)` once per tick. `runScheduler` (line 660) re-derives `effectiveResources` from the passed state and uses `crewSlotsAfterReserves`.
- Readout: `src/farmbench/tools/registry/scheduler.ts` (`get_action_capacity`, line 201) and `src/farmbench/engine/observe-views.ts` (line 7920).
- Binding helpers: `src/farmbench/tools/registry-work-order-activation.ts:168`, `src/farmbench/tools/registry-work-order-zones.ts:279`, `src/farmbench/tools/registry-work-orders.ts:2910`, `src/farmbench/engine/herd-work.ts:223`, `src/farmbench/runner/dispatcher.ts:441` and `:1579`.
- Fallback: `src/farmbench/engine/systems.ts:241` passes `options.resources ?? DEFAULT_CAPACITY_RESOURCES` into `createSchedulerSystem`.

## Probe evidence

`probe-01-capacity-orientation.seed1.out` and `probe-03-phase-recompute.seed1.out`:

- Baseline seed-1 fleet: 10 machine rows, 1 truck, 1 crew (owner), `machines: 10`, `trucks: 1`.
- `hire_worker` (index 0, skill 0.77): `crew: 1 → 2`, `effectiveCrewHoursFactor` kicked in during onboarding so `crewHours: 6 → 10.8` (not 12), demonstrating the ramp is applied.
- `buy_machine` used `subsoiler`: `machines: 10 → 11` immediately (lead 0 for used).
- After the day-1 Night pass, the next morning shows `machines: 0` because the winter lay-up pass laid up every idle machine (`machinery-system.ts#applyMachineLayUp`, line 2603; `isFreezingSeason` is `day <= 45 || day >= 330` in `machinery.ts:1595`). The derivation itself is behaving correctly; see [05-rebinding.md](05-rebinding.md) for the consequence.

## Defects

- **Catalog omission (F-01):** `registry-work-order-activation.ts:168`, `registry-work-order-zones.ts:279`, `registry-work-orders.ts:2910`, `engine/observe-views.ts:7920`, and `engine/herd-work.ts:223` call `capacityResourcesForState` without `catalog.equipment`, while `createSchedulerSystem`, `runScheduler`, and `get_action_capacity` pass it. On the probe, observation reports 11 machine slots after a yard-only purchase while dispatch reports 10. The scheduler tick is authoritative; the other callers are the ones to fix.
- **`machines` semantics (F-06):** the counter includes pulled implements and headers, not just power units. On seed 1, 10 "machine slots" come mostly from implements; only two tractors and one combine can execute machine passes. `schedulableMachines: 10` is therefore not a dispatch ceiling.
- **`bindableCrew` does not mean operation-bindable (F-03):** `workerAvailable` checks fatigue/injury/leave, not specialty/certification/PPE. After `hire_worker`, `bindableCrew: 2` and `schedulableCrew: 2` while the new hand cannot bind a till order (see [04-capacity-purchase.md](04-capacity-purchase.md)).

## Fixes

- Pass `catalog?.equipment` consistently into every `capacityResourcesForState` call (or default it from a single wrapper, e.g. `capacityResourcesForState(state, base, catalog)` used by every registry handler).
- Split the count: keep `machines` as the documented "serviceable fleet" metric if desired, but add `powerUnitSlots` (units with `power_hp > 0`) and use that in `availableSlotsFor` / `get_action_capacity` so the agent sees the true ceiling.
- Rename or extend `bindableCrew` to expose operation-qualified hands (`qualifiedCrewFor(operation)`), so "schedulable" cannot be mistaken for "assignable".
