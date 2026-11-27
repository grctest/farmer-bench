# 04 — Tick wiring

## Question
Does `runTick` invoke the night runner at the correct phase boundary?

## Documented intent
Docs: `lat.md/simulation#Tick ordering` and `scheduler.md#Scheduling loop` define Night as a system phase; `runTick` runs systems in canonical order.

## Source-verified trace
`runTick` (`engine/tick.ts#runTick`:80-106) advances phase then runs systems in `CANONICAL_SYSTEM_ORDER` (26-43). The night runner is not a tick system of its own: its **only live caller** is `createSchedulerSystem` (`scheduler/index.ts`:1856-1863), gated by `completedClock.phase === 'night'`. `runScheduler` is called later at :2065.

## Runtime probe
Not probed.

## Verdict
**WORKS** for phase gating. **Doc gap (High):** `scheduler.md`:61 says rules are applied 'after the scheduler pass', but the runner executes before `runScheduler` in the same tick (1858 < 2065).

## Finding and fix
Correct the doc to 'before dispatch in the Night scheduler pass', or move the runner after `runScheduler` if the prose is authoritative.

**Fix:** High
