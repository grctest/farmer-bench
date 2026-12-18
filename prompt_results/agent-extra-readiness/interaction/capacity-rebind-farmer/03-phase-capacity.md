# Stage 3 — Phase capacity

**Verdict:** WORKS (with a dead advisory helper and no throughput funnel exposed)
**Evidence:** source-verified; runtime-probed: none.

Question: does `phaseCapacity` reflect the computed resources and change when
capacity grows, and is it on the live dispatch path?

## What works

`src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`
(`capacity.ts:457-504`) validates resources (non-negative integers; fatigue in
`[0.5, 1]`; crew-hours factor in `[0, 1]`, `capacity.ts:461-482`) and computes:

- `crewHours = windowHours × ((crew − 1) × workerFactor + fatigue)`
  (`capacity.ts:497-500`) — a new hand raises `crew` and therefore crew hours;
- `machineHours = windowHours × machines`, `truckHours = windowHours × trucks`
  (`capacity.ts:501-502`);
- `fieldHours` from daylight overlap, or the full night window only with lights
  (`capacity.ts:483-490`, `overlapWithDaylight` at `:1085-1100`).

**Live-caller chain:**

- `src/farmbench/engine/scheduler/index.ts:2306` (`createSchedulerSystem`,
  completed-clock pass) → `runScheduler` at `:2528-2536` → the reserve/booking
  budget at `:708-716`, where
  `resolveOverheadReserveHours` (`:708`) and `crewSlotsAfterReserves` (`:709-714`)
  turn the phase capacity into `bookingCrewSlots`.
- `src/farmbench/tools/registry/scheduler.ts:213` (`get_action_capacity`),
  `src/farmbench/tools/registry-work-order-activation.ts:1011-1013`,
  `src/farmbench/engine/herd-work.ts:216`,
  `src/farmbench/engine/observe-views.ts:2115`,
  `src/farmbench/runner/dispatcher.ts:427-430`.

The reserve is single-sourced: `capacity.ts#overheadReserveHoursForState`
(`:514-545`) → `#resolveOverheadReserveHours` (`:813-832`) → `#availableCrewHours`
(`:598-610`) → `#crewHoursAfterReserves`/`#crewSlotsAfterReserves`
(`:617-640, 751-759`). `lat.md/scheduler.md#Capacity` and `#Scheduling loop`
state that "resources and `phaseCapacity` are derived once per tick so the
capacity snapshot, the reserve hold, and dispatch all agree with
`get_action_capacity`"; the code matches.

## What is broken or missing

- **`schedulableCrewSlots` has no live dispatch caller (finding L3).** It is
  published in `capacity.ts:766-779`, re-exported through
  `src/farmbench/public/engine.ts:806` / `engine-operations.ts:142`, and named in
  `lat.md/scheduler.md:47` as converting resources into schedulable slots, but
  its only in-repo callers are tests. Dispatch uses `crewSlotsAfterReserves`
  instead. The helper is fatigue-blind by construction and is marked "kept for
  callers that have no rostered reserve seam" (`capacity.ts:761-765`).
- **Blended crew factor.** `crewHours` prices every hired hand at one blended
  `workerFactor` (`capacity.ts:353-371, 497-500`), so a mixed ramped/onboarding
  crew is not individually auditable in the phase readout.
- **No per-phase dispatched/settled funnel (finding M1).** `PhaseCapacity`
  (`:439-454`) exposes hours only; the agent cannot compare "slots available"
  against "orders bound/completed" in the same window.

## Fix

- Either wire `schedulableCrewSlots` into a live readout or label it explicitly
  legacy/advisory in `lat.md/scheduler.md:47` and the public barrel so it is not
  mistaken for the dispatch authority.
- Document the blended-factor limitation on `PhaseCapacity`, or carry per-hand
  factors into `crewHours`.
- Add `slotsAvailable`, `slotsBound`, `ordersCompleted` and
  `ordersSkippedByGate{reason}` to the `get_action_capacity` payload
  (`src/farmbench/tools/registry/scheduler.ts:265-334`), sourced from the same
  `runScheduler` pass (`src/farmbench/engine/scheduler/index.ts:2528-2536`).
