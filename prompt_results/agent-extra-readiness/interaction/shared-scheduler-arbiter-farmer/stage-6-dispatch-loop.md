# Stage 6: Dispatch loop

Trace `runScheduler`: does the live loop call the sort/preempt/select helpers,
and are chosen orders actually settled?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | Tick system `scheduler` |
| Registration/availability | Always in the standard set (`engine/systems.ts:171-185`, `:148`) |
| Handler | `runScheduler` (`engine/scheduler/index.ts:663-...`), `createSchedulerSystem` (`:2079`) |
| Engine mutation | `advanceWorkOrder` (`index.ts:1039`), effects pushed (`:1044-1105`), progress recorded (`:1099`) |
| Scheduler/Night caller | `runTick` canonical order slot `scheduler` (`engine/tick.ts:33-50`) |
| Persisted state/invariants | Updated orders/effects committed into `FarmState`; invariant gate at Night |
| Observation/alert | Progress, completion notices, capacity readouts |
| Ledger/NAV | Fuel/wear and seed expenses posted by the scheduler pass |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Evidence class | source-verified |

## What works

- The live loop uses `sortWorkOrders` for active orders (`:732`),
  `selectNextQueuedOrder` for queued orders (`:1148`), and
  `preemptForHigherPriority` via `preemptQueuedOrder` (`:1216`, `:1502`).
- Chosen orders are not notice-only: `advanceWorkOrder` mutates progress and the
  resulting effects are collected and applied.
- Capacity is recomputed from live state each tick (`capacityResourcesForState`
  at `:684`), so dispatch and the capacity tool agree.

## What is broken or missing

- Preemption coverage is incomplete (stage 4).

## Fix

See F02-1.
