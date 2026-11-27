# Stage 2 — Baseline capacity

`capacityResourcesForState` must derive resources from live state rather than a constant.

## Intent (docs)

`lat.md/scheduler.md#Capacity` and `lat.md/machinery-labor.md#Contractor capacity` describe state-derived crew and machine capacity.

## Source-verified

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:194-241`:

- **Crew** = `1 + employed`, where employed counts `state.labour.workers[].employed` (`:199-202`, `:228`). Onboarding ramp reduces hours via `effectiveWorkerCrew / employed` (`:204-211`).
- **Machines** = `Math.max(base.machines, serviceable.length)` (`:212-220`, `:232`), where serviceable requires positive condition, not out-of-service, not grounded, not laid up for the year, and delivered by the current day (`:212-219`). A catalog excludes yard-only `construct`-only implements (`:214`, `isYardOnlyMachine:169-181`).
- **Trucks** = count of serviceable machines with `equipmentId` starting `grain_truck` (`:137-152`, `:221-223`, `:236`) — no phantom floor.
- `ownerCapacityMultiplier` derives from `ownerInjury` unless the base supplies one (`:237-239`).

## Verdict

**Functional with caveats.** Crew/trucks are purely state-derived; machines are state-derived above a floor. The floor and the base-supplied multiplier are the two override seams in F1/F2.
