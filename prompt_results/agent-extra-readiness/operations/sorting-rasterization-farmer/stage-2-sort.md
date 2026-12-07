# Stage 2: Sort

Is `sortWorkOrders` deterministic (tie-break by created tick then id) and priority-descending across enterprises?

**Verdict: Functional**, with a documented-comparator mismatch (FB-05-05).

| Trace field | Evidence |
|---|---|
| Tool/schema | exported `sortWorkOrders` (`src/farmbench/engine/scheduler/work-orders.ts:1470-1514`) |
| Registration/availability | public barrels `src/farmbench/public/engine.ts:829`, `engine-operations.ts:201` |
| Handler | `compareWorkOrderUrgency` (`work-orders.ts:1452-1468`) |
| Engine mutation | none (pure sort) |
| Scheduler/Night caller | `scheduler/index.ts:732` (active orders), `:1148` via `selectNextQueuedOrder`, `:1557`, `:1592`, `:1688` (resume passes); `carry-over.ts:486` (paused ranking) |
| Persisted state/invariants | none |
| Observation/alert | n/a |
| Ledger/NAV | n/a |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` |
| Evidence class | source-verified |

The sort is total and deterministic: priority descending, then `dueDay` ascending (undated last), then `createdTick` ascending, then id. Within a priority bucket it round-robins across `enterpriseId` queues (`work-orders.ts:1484-1512`), so enterprises are interleaved. `selectNextQueuedOrder` layers a 40-tick starvation override (`work-orders.ts:1638-1669`), which is deterministic too.

The prompt's "tie-break by created tick then id" omits the `dueDay` key that actually sorts before `createdTick` (`work-orders.ts:1459-1466`). Two same-priority orders created at the same tick but with different due dates dispatch by due date, not by id. Behaviour is sensible; the contract wording is stale (FB-05-05).
