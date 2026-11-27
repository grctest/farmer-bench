# Stage 3 — Phase capacity

## Question

Is `phaseCapacity` the actual per-phase limit applied to orders, or only a computed/advisory number?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity` (lines 25–29) says `phaseCapacity` derives per-phase availability from crew, machines, trucks, daylight and overhead reserve; `lat.md/simulation.md#Phase clock` (lines 7–11) fixes four phases with daylight/interactive windows. `lat.md/machinery-labor.md#Inputs and upkeep` (line 35) and `capacity.ts#overheadReserveHoursForState` describe the held-back reserve.

## What works

- `phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:92-129`) is enforced, not merely computed: `createSchedulerSystem` (`engine/scheduler/index.ts:981-988`) calls it each tick and passes `capacity.fieldHours` as `dispatchHours` to `runScheduler` (lines 1131–1146). On the `--seed 1` opening morning it returned `{windowHours:6, daylightHours:~10.99, fieldHours:~5.50, crewHours:6, machineHours:60, truckHours:6}` (`probes/out-opening.json`).
- The overhead reserve is real at booking time: `activateOperationWorkOrder` computes `schedulableCrew = schedulableCrewSlots(effectiveCrew, reserveHours)` (`tools/registry-work-order-activation.ts:696-704`) and queues when bound operators reach it (lines 711–723). With 1 hired hand, `crew:2` but `schedulableCrew:1`, so the second booking queued (`probes/out-round-limit.ts` context).
- Live callers exist in both engine and tool layers: `engine/scheduler/index.ts:988`, `runner/dispatcher.ts:378` (validation), `tools/registry/scheduler.ts:160` (the `get_action_capacity` readout), plus the published barrel `public/engine.ts#phaseCapacity`.

## What is broken or missing for an AI agent

- **The reserve is applied at booking but deliberately not re-applied in tick dispatch.** `engine/scheduler/index.ts:1126-1139` comments that "the default path dispatches the full window" (`dispatchHours = capacity.fieldHours`) and only an explicit `overheadReserveHours` override reduces it. So a farm that books to `schedulableCrew` still gets full `fieldHours` of auto-progress. This is documented in-code intent, but it means `get_action_capacity`'s `availableCrewHours` (which subtracts the reserve) is not the progress limit an agent actually experiences — an orientation mismatch, not a capacity-binding failure.
- `runner/dispatcher.ts:378-381` calls `phaseCapacity` and discards the result (validation only), so a reader might mistake it for an enforced dispatch step; the real enforcement is at `index.ts:988/1140`.

## Fix

1. Make the two paths consistent: either apply the reserve phase share in tick dispatch as well, or label `availableCrewHours` in `get_action_capacity` as a *booking* figure with a separate `dispatchFieldHours` field, so an agent is not misled about how much work a phase will actually absorb.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:92-129`, `#availableCrewHours:193-205`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981-988,1126-1146`; `src/farmbench/runner/dispatcher.ts:378-381`; `src/farmbench/tools/registry/scheduler.ts:160,214`; `--seed 1` probes `out-opening.json`, `out-round-limit.json`.
