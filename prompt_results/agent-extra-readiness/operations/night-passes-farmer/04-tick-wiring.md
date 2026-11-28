# 04 — Tick wiring

## Question
Does `runTick` invoke the night runner at the correct phase boundary?

## Documented intent
`lat.md/simulation#Tick ordering` and `lat.md/scheduler.md#Scheduling loop`: Night is a system phase; `runTick` runs systems in canonical order.

## Source-verified trace
`src/farmbench/engine/tick.ts#runTick:80-106` advances the phase then runs systems in `CANONICAL_SYSTEM_ORDER:26-43` (scheduler at index 3); `assertStateInvariants` runs at `:103`. The night runner is not its own tick system: its only live caller is `createSchedulerSystem` at `src/farmbench/engine/scheduler/index.ts:1856-1863`, gated by `completedClock.phase === 'night'`. `runScheduler` (dispatch) runs later at `:2065`.

## Verdict
**WORKS for phase gating; doc mismatch remains (Medium).** `lat.md/scheduler.md:61` says rules are applied "after the scheduler pass", but the runner executes before `runScheduler` in the same tick (`1858 < 2065`). `lat.md/scheduler.md:45` states the correct order ("first runs `runNightAutomations` … then dispatches"), so the doc is internally inconsistent.

## Fix
Correct `scheduler.md:61` to "before dispatch, inside the Night scheduler pass", or reorder the code if the prose is authoritative.

**Evidence:** source-verified (`tick.ts#runTick`, `scheduler/index.ts:1856-1863`, `:2065`, `scheduler.md:45,61` committed-artifact).
