# Stage 4: Tick wiring

Does `runTick` invoke the night runner at the correct phase boundary?

**Verdict: Functional, with a timing nuance.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `runTick` (`tick.ts:87-120`); `CANONICAL_SYSTEM_ORDER` (`tick.ts:33-50`) |
| Registration/availability | scheduler is the fourth system slot (after clock, climate, events) |
| Handler | `createSchedulerSystem.run` branches on `context.completedClock.phase === 'night'` (`scheduler/index.ts:2100-2107`) |
| Engine mutation | night automations applied to `working` state before carryover/dispatch |
| Scheduler/Night caller | `runNightAutomations` is called inside the scheduler system, not directly by `runTick` |
| Persisted state/invariants | `completedClock` is `state.clock` captured before `advancePhase` (`tick.ts:98-105`) |
| Observation/alert | notices created for each execution |
| Ledger/NAV | as in stage 3 |
| Source symbol | `src/farmbench/engine/tick.ts#runTick` |
| Evidence class | source-verified |

`completedClock` is the phase that just completed, not the phase being entered. So when the agent ends Evening and the clock advances to Night, the scheduler sees `completedClock = evening` and runs no night rules. The rules run on the tick that leaves Night (advancing to Morning). Because Night is non-interactive this is still "Night processing", but an agent that advances into Night and inspects will see nothing until the next tick. Recorded as FB-08-04 (Low).
