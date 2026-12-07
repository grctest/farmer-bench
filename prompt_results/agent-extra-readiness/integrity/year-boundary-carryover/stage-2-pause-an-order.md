# Stage 2: Pause an order

Pause a work order before day 365 so its TTL starts accumulating.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | pause tools |
| Reachable | Yes | |
| Executed | source-verified (no probe) | |
| Effective | Yes | `pausedDay`/`pausedYearIndex` written |
| Observable | Yes | paused age in observation |
| Settled/durable | Yes | persisted fields |
| Repeatable | Partial | owner-exhausted pause TTL resets |

## Trace

- `isPaused` covers the three paused statuses (`carry-over.ts:327-334`); pause kind mapping is `pausedKindForReason` (316-325).
- Night TTL check: `pausedDays(order, completedClock.day, completedClock.yearIndex) >= AUTO_CANCEL_PAUSED_DAYS` (`scheduler/index.ts:2147-2162`).
- Owner-exhausted handling rewrites the pause start every Night while the owner stays unavailable (`scheduler/index.ts:2163-2175`).

## What works

A normal pause accumulates absolute-day age across the boundary and cancels at 21 days.

## What is broken or missing

An owner-exhausted pause never accumulates age (F-08-1), so its TTL is effectively disabled.

## Fix

Keep the original pause stamp; track owner availability separately.
