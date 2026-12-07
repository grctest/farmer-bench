# Stage 7: Starvation check

With strict priority, do late-submitted or low-priority enterprise orders
eventually run rather than being starved forever?

**Verdict: Functional (by construction).**

| Field | Evidence |
| --- | --- |
| Tool/schema | No direct tool |
| Registration/availability | Inside `selectNextQueuedOrder` |
| Handler | `selectNextQueuedOrder` (`engine/scheduler/work-orders.ts:1647-1669`) |
| Engine mutation | None; selection only |
| Scheduler/Night caller | Dispatch loop (`scheduler/index.ts:1148`) |
| Persisted state/invariants | Uses `createdTick` as the wait clock |
| Observation/alert | A long-waiting order starts progressing |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder`, `#STARVATION_WAIT_TICKS` |
| Evidence class | source-verified |

## What works

- Once any queued order waits 40 ticks, it is chosen ahead of higher-priority
  newcomers (`:1653-1658`), so a continuously fed high-priority class cannot
  starve the low-priority enterprise indefinitely.
- A blocked oldest order is dropped from the local pending list and the loop
  tries the next candidate, so a single permanently blocked order does not
  wedge dispatch (`index.ts:1147-1160`).
- Overdue orders also gain priority bumps up to the documented cap
  (`scheduler/index.ts:2198-2241`).

## What is broken or missing

- No runtime 365-day starvation measurement was performed; the guarantee is
  source-verified only.

## Fix

None required for the mechanism.
