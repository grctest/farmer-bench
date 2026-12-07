# Stage 3: Preemption

Does `preemptForHigherPriority` pause a lower-priority active order on the same machine, mark it stale and release the machine?

**Verdict: Functional**, with one resource-selection limitation (FB-05-06, Low).

| Trace field | Evidence |
|---|---|
| Tool/schema | `preemptForHigherPriority` (`work-orders.ts:1564-1604`); wrapper `preemptQueuedOrder` (`scheduler/index.ts:1481-1517`) |
| Registration/availability | exported; called at `scheduler/index.ts:1216` when a queued order cannot get slots/machine/operator |
| Handler | candidate selection `scheduler/index.ts:1490-1500` (active, `machineId !== null`, lower priority, sorted by priority then id) |
| Engine mutation | displaced order → `queueWorkOrder` + `stale: true` (`work-orders.ts:1595-1601`) |
| Scheduler/Night caller | `preemptQueuedOrder` from the dispatch loop |
| Persisted state/invariants | `queueWorkOrder` releases machine and operator (`work-orders.ts:760-773`); status becomes `queued`, so `ALLOWED` transition is legal |
| Observation/alert | `stale` is exposed in `WorkOrderObservation` (`observe.ts:1389`) and `pausedReason` carries the preemption note |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority` |
| Evidence class | source-verified |

The displaced order is returned to the deterministic queue rather than parked in a paused state, so `selectNextQueuedOrder` can rebind it later. That matches the documented intent (no stranded preempted work).

Limitation: `preemptQueuedOrder` always passes `machineId: candidate.machineId` and never an operator id (`scheduler/index.ts:1502-1511`). When the incoming order was blocked purely on operator capacity, the preemption still targets a machine-holding order. Because `queueWorkOrder` releases both bindings, an operator is freed indirectly, but the chosen victim is not necessarily the order holding the scarce operator. Recorded as Low (FB-05-06).
