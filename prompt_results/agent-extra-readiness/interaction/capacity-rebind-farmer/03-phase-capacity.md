# Stage 3 — Phase capacity

`phaseCapacity` must turn current resources into slot hours and be called on the live dispatch path.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop` says resources and `phaseCapacity` are derived once per tick so the capacity snapshot, reserve hold and dispatch agree with `get_action_capacity`.

## Source-verified

- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:284-326` validates resources (`:288-301`), uses `phaseWindow` + `daylightHoursForRunDay` for interactive field hours (`:306-313`), and returns `crewHours = windowHours × ((crew-1) × workerFactor + ownerMultiplier)`, `machineHours = windowHours × machines`, `truckHours = windowHours × trucks` (`:319-325`).
- Live callers: `scheduler/index.ts#runScheduler:695-700` computes `crewAfterReserve` and `bookingCrewSlots` for dispatch; `:1854-1855` in the Night carry-over/queue path; `tools/registry/scheduler.ts:188` for `get_action_capacity`; `tools/registry/animal-care.ts:385-387`, `engine/herd-work.ts:114-118`, `tools/registry-work-order-activation.ts:990`, `engine/observe-views.ts:1341`. All pass resources from `capacityResourcesForState`, so slot counts follow live state.

## Verdict

**Functional.** Phase capacity is a pure function of current resources and clock, and every live caller derives those resources from current state before calling it.
