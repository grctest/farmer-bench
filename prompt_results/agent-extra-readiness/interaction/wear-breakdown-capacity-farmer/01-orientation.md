# Stage 1 — Orientation

Persona step: read condition, hours, `outOfService`, grounding and fleet-derived slots before working the fleet.

## Source-verified

`get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:694`) publishes per machine: `condition`, `engineHours`, `outOfService`, `grounded: machineGrounded(machine)`, `readyTick`, `partsStatus`, `repairTimeDays`, `fuelTankL`, `usableFuelL`, `lowFuelReserve`, freezing/cold-start context, and `hoursUntilService`. `get_action_capacity` (`tools/registry/scheduler.ts:176`) publishes `machines`, `crew`, `trucks`, `overheadReserveHours`, `availableCrewHours` and paused/resumed queue data, derived from `capacityResourcesForState` (189–193). `buildObservation` (`engine/observe.ts#buildObservation`) emits `capacity.machineSlots`/`crewSlots` from the same model (`observe-views.ts:3080-3093`).

## Runtime probe (seed 1)

`get_machinery_status` opening fleet: 10 machines; sample `utility_tractor_75 condition:65, grounded:false, out:false, tank:70, usable:65`; `row_crop_tractor_150 condition:55`. `get_action_capacity`: `{crew:1, machines:10, trucks:1, overheadReserveHours:1.36, availableCrewHours:5.66}`. After synthetic grounding of all 10 machines (`condition:39, outOfService:true, readyTick:1000` injected before `createSession`), the status view showed `grounded:true` and capacity showed `{machines:1, trucks:0, crew:1}`.

## What works / what is broken

- **Works**: condition, hours, grounding and slots are public and agree with the capacity model; a single grounded machine reduced slots 10→9 (probe).
- **Broken**: the all-grounded case floors at 1 machine slot, so the agent cannot see "no serviceable fleet" in `machineSlots`; it must cross-check `grounded` flags itself.
- **Fix**: expose `serviceableMachines` count alongside `machines` in `get_action_capacity` (`tools/registry/scheduler.ts#get_action_capacity`) and in `Observation.capacity` (`engine/observe.ts#Observation`), so the phantom floor is visible even if kept for compatibility.
