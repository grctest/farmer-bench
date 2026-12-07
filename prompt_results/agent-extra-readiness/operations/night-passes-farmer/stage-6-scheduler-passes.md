# Stage 6: Scheduler passes

Do nightly scheduler passes run after the standing rules, in order?

**Verdict: Functional** in code; the design doc contradicts itself on ordering.

| Trace field | Evidence |
|---|---|
| Tool/schema | `createSchedulerSystem` (`scheduler/index.ts:2079-2517`) |
| Registration/availability | scheduler slot in `CANONICAL_SYSTEM_ORDER` (`tick.ts:37`) |
| Handler | at Night, in order: `runNightAutomations` (`:2100-2133`) → carry-over pass (`:2134-2320`) → resume plan (`:2272-2295`) → dispatch (`:775-1111`, `:1143-1440`) |
| Engine mutation | automation state, then order cancellation/bumps/releases, then dispatch/advance |
| Scheduler/Night caller | `runTick` |
| Persisted state/invariants | invariants checked at the end of `runTick` (`tick.ts:116-119`) |
| Observation/alert | automation, stale, overdue and mask-fallback notices |
| Ledger/NAV | automation costs, dispatch fuel/wear, completion effects |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Evidence class | source-verified |

`lat.md/scheduler.md:61` says "At Night it first runs `runNightAutomations`, then ... carryover ..., and only then dispatches", which matches the code. `lat.md/scheduler.md:80` says the runner "applies enabled rules after the scheduler pass", which contradicts line 61 and the code. Recorded as FB-08-02 (Low, documentation).
