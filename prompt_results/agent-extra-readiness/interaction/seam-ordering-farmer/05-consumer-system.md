# Stage 5 — Consumer system

## Question

Does `runScheduler` read the freshly produced trafficability or the previous tick's value?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop:31-35` says `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` wraps `runScheduler` and gates crop completion, qualification, truck slots and fatigue; `lat.md/scheduler.md:3-5` calls work orders the single mutation path for field operations. `lat.md/work-windows` (`lat.md/weather.md:35`) combines field trafficability into work-window verdicts. No doc states that the scheduler's boolean is produced later in the tick.

## What works

- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981-986` is the live TickSystem named `'scheduler'`; it calls `runScheduler` at `:1140`. `runScheduler:245-251` validates field hours and resources, then advances real work orders.
- The trafficability gate is real and functional at four sites: `:383-399` (active orders pause with `pausedReason 'field not trafficable'`), `:522-529` (queued dispatch skips non-trafficable fields), `:827-836` (weather-resume), `:869-878` (machine-breakdown recovery). All read `field.trafficable` directly from the state passed into the tick.
- The consumer mutates real state: the `--seed 1` flood probe's fresh-order branch produced `paused_weather / field not trafficable`, and the stale-order branch produced `complete` — a genuine settlement difference, not a notice.

## What is broken or missing for an AI agent

- Because `createStandardSystems` pushes the scheduler at `systems.ts:153-161` and agronomy at `:162-168`, every one of those four reads sees the value written by the *previous* tick's agronomy pass. There is no re-derivation from soil or a `weatherForRunDay` call inside `runScheduler`.
- Tool-level gates read the same boolean at call time (`src/farmbench/tools/registry-work-order-planting.ts:198,893`, `registry-work-order-harvest.ts:70,296`, `src/farmbench/tools/registry/work-windows.ts:44`), so an agent can be told the field is trafficable by a read tool and then have its order completed/paused on the other vintage at `end_phase`.
- The pause reason `'field not trafficable'` carries no tick/vintage, so the agent cannot reconcile the observation with the scheduler decision; this is the agent-visible symptom of [F3](findings-and-fixes.md).

## Fix

1. Move the scheduler after agronomy ([stage 2](02-canonical-order.md)); no change to the four read sites is then required for same-tick freshness.
2. Include the consumed trafficability value and tick in the pause/advance result or a bounded notice (e.g. `trafficableAtDispatch`) so tool-level reads and scheduler decisions can be reconciled.
3. Add a parameterized regression test over all four read sites using a flood-flipped field, asserting they observe `false` in the same tick.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#runScheduler:245-251,383-399,522-529,827-836,869-878`, `#createSchedulerSystem:981-986,1140`; `src/farmbench/engine/systems.ts:153-168`; `src/farmbench/tools/registry/work-windows.ts:44`; `src/farmbench/tools/registry-work-order-planting.ts:198,893`; probe `probe-seam.ts.out.sameTickCase`; `lat.md/scheduler.md#Scheduling loop:31-35`.
