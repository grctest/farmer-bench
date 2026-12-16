# Stage 2 — Pause creation

Question: does a breakdown or operator gap create a paused order with a running clock?

## What works

- **source-verified** every pause writer stamps `pausedDay`/`pausedYearIndex`:
  machinery breakdown/fire/grounded/dry-tank/frozen pauses
  (`engine/machinery-system.ts:526-590`), stop-rule and trafficability pauses
  (`scheduler/index.ts:644,876-1067`) and the tool pause (`registry/scheduler.ts:482`).
- **source-verified** `pauseWorkOrder` sets the paused status and, for weather/zone pauses,
  releases the operator while keeping the machine (work-orders.ts:811-835).
- **source-verified** the TTL uses absolute run days (`pausedDays`, carry-over.ts:366-385), so a pause spanning the year boundary still ages.

## Gaps

- The TTL guard requires `pausedDay !== null` (`scheduler/index.ts:2358-2361`); a legacy or hand-built paused order without the stamp would never expire. All current writers stamp, so this is a legacy-data risk only.

## Fix

- Backfill a missing `pausedDay` from the order's `lastProgressTick`/creation tick at load, or fail closed with a domain error.
