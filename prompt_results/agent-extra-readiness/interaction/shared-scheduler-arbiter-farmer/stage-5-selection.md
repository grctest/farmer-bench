# Stage 5: Selection

Trace `selectNextQueuedOrder`: does it pick by the same comparator, and does it
account for the enterprise that submitted the order?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | No direct tool |
| Registration/availability | Exported and called in the dispatch loop |
| Handler | `selectNextQueuedOrder` (`engine/scheduler/work-orders.ts:1647-1669`), `longestWaitingQueued` (`:1618-1636`), `queueWaitTicks` (`:1607-1615`) |
| Engine mutation | None; returns one order |
| Scheduler/Night caller | `scheduler/index.ts:1148` |
| Persisted state/invariants | Reads `status`, `createdTick`, `priority`, `enterpriseId` |
| Observation/alert | Chosen order's progress appears in the next observation |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder` |
| Evidence class | source-verified |

## What works

- It uses `sortWorkOrders` for the head (`:1660`), so selection and sort agree.
- A queued order that has waited `STARVATION_WAIT_TICKS` (40 ticks, `:1638`) is
  selected ahead of strict priority (`:1653-1658`), which is the starvation
  guard.
- Within the head's priority and enterprise it prefers the longest-waiting order
  (`:1662-1668`), so equal-priority orders rotate.

## What is broken or missing

- Enterprise identity is again `enterpriseId ?? fieldId` (`:1665-1666`); the
  40-tick threshold is a private constant not documented in
  `lat.md/scheduler.md` (F02-3).

## Fix

See F02-2/F02-3.
