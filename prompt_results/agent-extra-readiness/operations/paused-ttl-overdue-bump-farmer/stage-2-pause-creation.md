# Stage 2 - Pause creation

## Where pauses are stamped

`src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder` (`work-orders.ts:799-822`) sets `status` by kind (`paused_weather` / `paused_operator` / `paused_zone_blocked`), clears the operator for weather/zone pauses, and always stamps `pausedReason`, `pausedDay` and `pausedYearIndex`.

Live callers:

- Machine breakdown / refuel / grounding: `src/farmbench/engine/machinery-system.ts:541-601` (five pause sites).
- Scheduler dispatch: `src/farmbench/engine/scheduler/index.ts:669` (paused helper), `:862`, `:914`, `:942`, `:975`, `:1025`, `:1053` (operator exhaustion, weather, zone block).
- Manual agent pause: `pause_work_order` tool, `src/farmbench/tools/registry/scheduler.ts:440-470`.

## Does the clock run?

Yes: `pausedDays` (`carry-over.ts:376-395`) is computed from `pausedDay`/`pausedYearIndex` on absolute run days, so the age survives year boundaries and starts at day 0 on the pause day. The Night pass reads it each night (`index.ts:2284`).

## What works

Every pause kind carries the same stamp, so the TTL is uniform across breakdown, operator, weather and manual pauses - as documented in `lat.md/scheduler.md#Carry-over and resume`.

## What is missing

- A restored/legacy paused order with `pausedDay === null` never ages (`pausedDays` returns 0, `carry-over.ts:386`) and the Night TTL guard requires `pausedDay !== null` (`index.ts:2283`), so it can stay paused forever. Low-probability legacy seam (F6).
- The pause stamp is not refreshed when the pause kind changes (e.g., owner recovery only edits `pausedReason`, `carryOverOwnerPause` `carry-over.ts:465-479`), which is intentional for TTL ageing but means the reason no longer matches the original pause.
