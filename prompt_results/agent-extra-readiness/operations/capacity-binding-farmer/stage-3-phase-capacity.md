# Stage 3 - Phase capacity

Is `phaseCapacity` the actual per-phase limit applied to orders?

## What works

`phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:476-523`) validates resources, then computes for the current phase:

- `windowHours` from `PHASE_WINDOWS` (`:502-503`).
- `fieldHours`: the window's daylight overlap for interactive phases, or full window hours at night only with installed lights (`:504-509`).
- `crewHours`, `machineHours`, `truckHours` as window hours scaled by crew (with worker factor and fatigue), machines and trucks (`:516-522`).

It is applied, not just computed:
- `createSchedulerSystem` computes `capacity = phaseCapacity(completedClock, resources)` from live state and passes `capacity.fieldHours` into `runScheduler` (`src/farmbench/engine/scheduler/index.ts:2219-2223,2454`).
- `runScheduler` rejects zero/negative field hours and uses `fieldHours` to bound operator availability and per-order work hours (`:1611-1640,1900-1930`), so night work without lights gets zero field hours.
- `get_action_capacity` reports the same figure to the agent (`src/farmbench/tools/registry/scheduler.ts:193-230+`), and `crewSlotsAfterReserves`/`schedulableCrewSlots` apply the overhead reserve to the crew budget (`capacity.ts:685-745`).

## What is broken or missing

- **`FB-04-03` (Low): window hours do not match the tick cadence.** The clock advances each phase as exactly one quarter of a 365-day year (`src/farmbench/engine/clock.ts:100-131`, four phases/day), i.e. 6 simulated hours per phase, while `PHASE_WINDOWS` declares 6/5/4/9 hours (`clock.ts:20-49`). `phaseCapacity` multiplies the window hours, so the night phase (6 ticks) grants 9 hours of capacity while morning (6 ticks) grants 6. Per day the sum is 24 h, but per phase the capacity budget is not proportional to the ticks actually simulated, and no caller enforces the window boundaries at a phase transition.
- `phaseCapacity` is a *snapshot* function: it does not itself reserve anything. Enforcement depends on callers passing `fieldHours`/slots through, which the scheduler does; a tool that calls `phaseCapacity` for display (capacity truth view) can disagree with the dispatch budget when the reserve/chore inputs differ (`capacityWithChoreReserve` is applied in the scheduler and tool, but the observation gate view does not apply it - `observe-views.ts:1663`).

## How to fix

- `FB-04-03`: make the hour model and the tick model one authority - derive phase hours from `24 / PHASES_PER_DAY`, or add an hour coordinate to the clock advanced by the window length (see also the four-phase-clock audit).
- Ensure every display of capacity routes through the same reserve/chore-equipped derivation as dispatch.

## Evidence

- `src/farmbench/engine/scheduler/capacity.ts:476-523,685-745`; `src/farmbench/engine/scheduler/index.ts:2219-2223,2454,1611-1640,1900-1930`; `src/farmbench/engine/clock.ts:20-49,100-131`; `src/farmbench/tools/registry/scheduler.ts:193-230`; `src/farmbench/engine/observe-views.ts:1663`.
- `lat.md/scheduler.md#Capacity`.
- Runtime: not re-probed.
