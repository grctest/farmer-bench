# Stage 4 - Overdue bump

Nightly, is an overdue order's priority raised by at most `OVERDUE_BUMP_CAP`?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No tool; Night carry-over policy. |
| Registration/availability | `OVERDUE_BUMP_CAP = 7` (`src/farmbench/engine/scheduler/carry-over.ts:123`). |
| Handler | In the Night block, if `isOverdue(...)`: read `bumps = carried.overdueBumps ?? 0`; if `bumps < OVERDUE_BUMP_CAP`, set `priority + 1` and `overdueBumps: bumps + 1`; always emit an `OVERDUE_ORDER` notice (`src/farmbench/engine/scheduler/index.ts:2204-2244`). |
| Engine mutation | `priority` and `overdueBumps` are persisted on the work order. |
| Scheduler/Night caller | `createSchedulerSystem` Night block. |
| Persisted state/invariants | `overdueBumps` is documented as a lifetime per-order budget (`src/farmbench/engine/scheduler/work-orders.ts:500-506`). |
| Observation/alert | `OVERDUE_ORDER` notice each night, with a different message once the budget is spent; `carryoverObservation` reports counts. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/engine/scheduler/index.ts` overdue block; `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`. |
| Evidence class | source-verified. |

## Trace

The bump is bounded: after seven increments the branch stops raising priority and the notice says the budget is spent. Priority is not cosmetic - `sortWorkOrders` buckets by descending priority and dispatches higher buckets first (`src/farmbench/engine/scheduler/work-orders.ts:1470-1514`), and `selectNextQueuedOrder` consumes that order (`src/farmbench/engine/scheduler/work-orders.ts:1647-1669`). A starvation override can still dispatch the longest-waiting order after 40 ticks, so the bump is a boost, not an absolute lock.

Caveat (finding F13-4): the budget is lifetime, never reset. An order that dispatches, is later paused again and becomes overdue a second time receives no new bumps.

This stage is functional for the bounded-bump guarantee.
