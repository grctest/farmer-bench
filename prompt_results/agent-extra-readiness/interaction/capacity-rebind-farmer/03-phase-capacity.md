# Stage 3 — Phase capacity

## Question

Does `phaseCapacity` derive per-phase slot counts from current resources, and is it called on the live dispatch path?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity:29` names `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` as the per-phase availability derivation; `lat.md/scheduler.md#Scheduling loop:33-35` names `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` / `#runScheduler` as the TickSystem entry point that gates crop completion and enforces resources. `lat.md/simulation#Tick ordering:15-17` fixes one canonical system order so every caller sees the same physics.

## What works

- `capacity.ts#phaseCapacity:92-129` validates resource inputs and computes `windowHours`, `daylightHours`, `fieldHours` (daylight overlap for interactive phases), `crewHours = windowHours * (crew - 1 + ownerMultiplier)`, `machineHours = windowHours * machines`, `truckHours = windowHours * trucks`. It is genuinely resource-sensitive: the `--seed 1` probe at the opening clock produced `phaseCapacity(clock, DEFAULT)` = `{crewHours:12, machineHours:6}` but `phaseCapacity(clock, capacityResourcesForState(state))` = `{crewHours:6, machineHours:60}`.
- It has live callers: `src/farmbench/tools/registry/scheduler.ts:160` (`get_action_capacity`), `src/farmbench/runner/dispatcher.ts:378-381` (session init), and `src/farmbench/engine/scheduler/index.ts:988` (tick system). `availableCrewHours` / `schedulableCrewSlots` / `resolveOverheadReserveHours` (`capacity.ts:193-241`) are consumed by the same tool at `registry/scheduler.ts:161,214,224`.
- The **dispatch** path does consult live resources: `index.ts#runScheduler:264,326-332` computes `availableSlots = min(effectiveResources.machines − boundMachines, effectiveResources.crew − boundOperators)` and queues an active order with `phase_capacity` when slots are exhausted; queued-order promotion uses `effectiveResources.trucks` at `:504`. The `--seed 1` throughput probe saw exactly 1 active order at crew 1 and 2 active at crew 3.

## What is broken or missing for an AI agent

- **The tick system freezes the base resources.** `src/farmbench/engine/systems.ts#createStandardSystems:153-161` builds `createSchedulerSystem({ resources: options.resources ?? DEFAULT_CAPACITY_RESOURCES })`, where `options.resources` is the `createSession` argument (`dispatcher.ts:362,386-388`). `createSchedulerSystem.run` then calls `phaseCapacity(completedClock, options.resources)` at `index.ts:988` and passes the same raw `options.resources` into `runScheduler` at `:1140-1146`. The live recomputation happens only *inside* `runScheduler` (`:264`), one layer below the tick system.
- **The tick's resource-derived phase fields are dead.** Grep of `index.ts` shows `capacity` is consumed only for `windowHours` (`:1049,1096`) and `fieldHours` (`:1131-1139`); `crewHours`, `machineHours` and `truckHours` from `:988` are never read. `dispatcher.ts:378-381` likewise calls `phaseCapacity` and discards the result. The frozen value is currently harmless but latent: any future dispatch rule that reads `capacity.machineHours` would use the session-start default (machines = 1) instead of the live fleet (machines = 10–11).
- `fieldHours` itself is daylight/window-derived (`:113-117`), so capacity growth cannot extend the clock window. That is by design, but an agent may interpret "more slots" as "longer windows"; tooling should say so.

## Fix

1. In `createSchedulerSystem.run` (`index.ts:986-988`), recompute `const resources = capacityResourcesForState(state, options.resources)` each tick and pass it to both `phaseCapacity(completedClock, resources)` and `runScheduler(..., resources, ...)`.
2. Use the live reserve (`resolveOverheadReserveHours(state, resources)`) at `index.ts:1131-1139` instead of `options.resources.overheadReserveHours ?? 0`, or remove the unused resource-derived fields from the tick's `phaseCapacity` call and keep the authoritative computation only in `get_action_capacity` / `runScheduler`.
3. Delete the discarded `phaseCapacity` call at `dispatcher.ts:378-381`, or return/store its result so session initialization is not a no-op.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:92-129`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981-988,#runScheduler:245-264,326-332,1140-1146`; `src/farmbench/engine/systems.ts:153-161`; `src/farmbench/runner/dispatcher.ts:362,378-381`; `src/farmbench/tools/registry/scheduler.ts:156-160`; `--seed 1` probe fields `baseline.phaseDefault`, `baseline.phaseLive`, `baseline.cap`, `throughput.*.capAfterActivation`.
