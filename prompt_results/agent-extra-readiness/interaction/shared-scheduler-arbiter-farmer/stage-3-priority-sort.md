# Stage 3: Priority sort

Trace `sortWorkOrders`: is the comparator truly ordering by priority, and is it
the one the live scheduler calls?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | No direct tool |
| Registration/availability | Exported from the scheduler barrel (`public/engine.ts:829`) and called internally |
| Handler | `sortWorkOrders` (`engine/scheduler/work-orders.ts:1470-1514`), `compareWorkOrderUrgency` (`:1452-1468`) |
| Engine mutation | None; returns a new array |
| Scheduler/Night caller | `runScheduler` sorts active orders (`scheduler/index.ts:732`), paused orders (`carry-over.ts:486`), and resume candidates (`index.ts:1557,1592,1688`) |
| Persisted state/invariants | Does not mutate orders |
| Observation/alert | Order of dispatch is reflected in progress/notices |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` |
| Evidence class | source-verified |

## What works

- Primary key is priority descending; ties break by due day, then creation tick,
  then id (`work-orders.ts:1456-1467`), so the sort is deterministic.
- Within each priority bucket it interleaves enterprises round-robin
  (`:1474-1512`), so one enterprise cannot monopolize a bucket. This directly
  disproves the prompt's suspected "strict priority ignores enterprise" seam.
- The live scheduler calls it, not a duplicate comparator.

## What is broken or missing

- The bucket key is `order.enterpriseId ?? order.fieldId` (`:1489`), and
  `enterpriseId` defaults to `fieldId` (F02-2), so the rotation is per field for
  almost all orders.

## Fix

See F02-2.
