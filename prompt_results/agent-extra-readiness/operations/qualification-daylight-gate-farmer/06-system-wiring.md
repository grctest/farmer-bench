# Stage 6 — System wiring

Question: does `createSchedulerSystem` wire the qualification and daylight gates into the live scheduler?

## Source-verified wiring

`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1844` returns the tick system named `scheduler`. Its `run` callback:

- derives live capacity once (`capacityResourcesForState`, `phaseCapacity`) at `:1854-1855` so the capacity snapshot, reserve hold and dispatch agree;
- runs the Night automation pass at `:1856-1863` via `runNightAutomations` and emits `AUTOMATION_EXECUTED` notices for executions (`:1864-1880`);
- cancels stale paused orders and releases idle operators on Night at `:1881-1889`;
- calls the main dispatch path that contains `selectNextQueuedOrder` (`:1064`), all eight `operatorQualifiedForOperation` gate calls (`:1106-1170`) and the `fieldHours > 0` guard (`:1031`).

`src/farmbench/engine/systems.ts:174` supplies `createSchedulerSystem` to the standard system set; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43` fixes `scheduler` as slot 4 (after clock/climate/events, before agronomy); `runTick` advances the clock first and then runs the systems in that order, rejecting divergent sets via `assertSameSystemSet`.

## Runtime probe [runtime-probed]

`bun run farmbench smoke --seed 1` advanced 4 phases; `bun run farmbench run --seed 1` completed 1460 steps. `bun /tmp/opencode/fb020-probes/state.ts` confirmed `gridTickEnabled(standard) = false` and `gridTickEnabled(realism_v1) = true`, i.e. the ruleset wiring is live and the scheduler's standard path is unchanged by realism code.

## Verdict

**Works.** The gates are inside the live system, not a parallel helper. The only wiring-level observation is that `runNightAutomations` execution notices are emitted for every execution record, including `applied: false` reasons such as `power_unavailable` (`index.ts:1865-1877`), which can over-report Night automation activity; that is tracked for the night-asset audit, not here.

## Fix

No scheduler wiring change required. If telemetry is tightened, filter `automation.executions` on `applied` before emitting `AUTOMATION_EXECUTED`, leaving refusals as their own reason-coded notices.
