# Stage 6 — Dispatch loop

Does the live `runScheduler` call sort/preempt/select and settle chosen orders?

## Intent (docs)

`lat.md/scheduler.md#...`: `createSchedulerSystem` wraps `runScheduler`, posts fuel/wear and gates completion.

## Source-verified

- `src/farmbench/engine/scheduler/index.ts#runScheduler` imports all three helpers (`:54-59`), calls `selectNextQueuedOrder(pendingQueued, completedClock.ticks)` at `:1064` inside the dispatch while-loop, calls `preemptQueuedOrder` at `:1132`, and uses `sortWorkOrders` at `:666,1363,1398,1472`. **[source-verified]**
- Chosen orders are bound, progressed and completed through the normal work-order lifecycle; `assertStateInvariants(next)` runs at `:1268`. **[source-verified]**

## Verdict

**Works.** The helpers are on the live path, not advisory, and dispatch settles real work. No finding on this stage.
