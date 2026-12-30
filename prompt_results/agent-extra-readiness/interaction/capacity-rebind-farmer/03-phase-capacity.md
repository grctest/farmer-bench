# 03 Phase capacity — slot counts track computed resources

**Verdict:** works on the live path. `phaseCapacity` derives crew/machine/truck hours from the current resource counts; the crew slot count ignores the onboarding multiplier.

**Evidence:** `source-verified`, `runtime-probed` (`probe-01`, `probe-03`).

## Source trace

`src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` (line 470):

- validates non-negative integer resources;
- `windowHours` from `phaseWindow(clock.phase)` (morning 6, afternoon 5, evening 4, night 9 — `engine/clock.ts#PHASE_WINDOWS`);
- `fieldHours` = daylight overlap for interactive windows; for the non-interactive Night, `windowHours` only when `nightLights === true`, else 0 (`overlapWithDaylight`, line 1099);
- `crewHours = windowHours * ((crew - 1) * effectiveCrewHoursFactor + fatigueMultiplier)`;
- `machineHours = windowHours * machines`;
- `truckHours = windowHours * trucks`.

`crewSlotsAfterReserves` (line 764) subtracts the standings/overhead/milking reserves from `crewHours` and returns `slots = crewHours > 0 ? effectiveCrew : 0` (line 777). `availableSlotsFor` (line 665) then returns `min(machines - usedMachines, crewSlots - usedOperators)`.

## Live dispatch path

- `createSchedulerSystem` (`scheduler/index.ts:2309`) computes `resources` and `phaseCapacity(completedClock, resources)` once per tick and uses the same `bookingCrewSlots` / `availableSlotsFor` in the queued-order loop (`scheduler/index.ts:1281, 1361`).
- `get_action_capacity` (`registry/scheduler.ts:213`) computes the same `phaseCapacity` and `crewSlotsAfterReserves`; `lat.md/scheduler.md:63` asserts the readout and dispatcher agree.
- `createSession` (`runner/dispatcher.ts:439`) validates the initial capacity with `phaseCapacity`.
- `activateOperationWorkOrder` (`registry-work-order-activation.ts:1122-1130`) recomputes `phaseCapacity` and `schedulableCrew` for the activation decision.
- `observe-views.ts:7921-7923` publishes the current and per-phase boards.

## Probe evidence

`probe-01` / `probe-03` (seed 1, day 1):

| Resource change | `crewHours` (morning) | `machineHours` (morning) | `schedulableCrew` |
|---|---|---|---|
| baseline (crew 1, machines 10) | 6 | 60 | 1 |
| after `hire_worker` (crew 2, onboard 0.8) | 10.8 | 60 | 2 |
| after buying used `subsoiler` (machines 11) | 10.8 | 66 | 2 |
| afternoon (crew 2) | 9 | 55 | 2 |
| evening (crew 2) | 7.2 | 44 | 2 |

The phase board in `get_observation.capacity.phases` shows all four windows with the same live counts, so the slot count demonstrably changes when resources grow.

## Defects

- **Slot count ignores the onboarding multiplier (F-03 minor):** `crewSlotsAfterReserves` returns `effectiveCrew` (the raw headcount) whenever any productive hours remain, while `crewHours` uses `effectiveCrewHoursFactor`. A newly hired hand still in the 14-to-16-day ramp contributes ~0.8 of a crew-hour but is counted as a full slot. The probe shows `schedulableCrew: 2` and `crewHours: 10.8` (not 12) simultaneously.
- **`availableSlotsFor` ignores operation-specific capability:** it only takes integer machine/crew counts already bound. That is fine for a global cap, but because `machines` includes implements (F-06) the slot branch can overstate availability for an operation whose capable machine is already bound; `capacityTruthView` was intended to explain this and is not exposed (F-02).
- **Night field capacity requires lights:** `nightLights` is false on the seed-1 farm, so `fieldHours: 0` and field work cannot be scheduled at Night. That is correct by design, but the agent has no explicit readout saying "install lighting to unlock night field hours" in `get_action_capacity` (the observation has `fieldHours: 0` only).

## Fixes

- Use `resources.effectiveCrewHoursFactor` when computing `slots` (e.g. floor/ceil the ramped hand count) or publish both `crewSlots` (raw) and `rampedCrewSlots` so the agent can see the difference.
- Add a per-operation slot readout using the same `machineCapabilityVerdict` filter that dispatch uses; surface the `governingConstraint` from `capacityTruthView` (F-02).
- Include `nightLights` and `fieldHours` in the capacity payload (the observation already has them; `get_action_capacity` has `crewHours` and `machines` but not `daylightHours`/`fieldHours`/`nightLights`).
