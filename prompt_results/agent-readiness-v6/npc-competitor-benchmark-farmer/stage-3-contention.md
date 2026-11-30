# Stage 3 — Contention

**Verdict:** Partially functional. NPC elevator bookings genuinely shrink the agent's delivery capacity through `competitorQueueBuForDay`, but the reported NPC contractor-capacity percentage is not consumed by any live hiring or scheduling gate (F109-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Elevator contention enforced | `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay:282`, callers `:472,561,643,1233` | source-verified | pass |
| Slot-full gate | `logistics.ts:1235` (`already + npcBooked + bushels > capacityBu`) | source-verified | pass |
| Contractor pct reported | `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary:245`; `observe-views.ts:3190` | source-verified | pass |
| Contractor pct consumed by live gate | `shareArenaCapacity` callers → only `validity/competitors.ts` | source-verified | **F109-01** |

## Complete trace

- **Exposed:** `get_elevator_slots` and `get_shared_market` disclose `bookedUnits` and `availableUnits`.
- **Reachable:** contention applies when a delivery/booking is scheduled on a slot with NPC occupancy.
- **Executed:** delivery gate subtracts NPC booked bushels from receiving capacity.
- **Effective:** elevator slots shrink; contractor-capacity percentage does not reduce the agent's contractor hours or scheduling capacity.
- **Observable/recoverable:** `SLOT_FULL` code and next-available-day alternative.
- **Settled/durable:** farm reservations mirrored onto slots across refresh.
- **Repeatable/economical:** contention recomputed each tick.
- **Finding link:** F109-01.

## Renewal (current source)

Renewed 2026-11-30: F109-01 resolved — `contractorSharePct` now scales published contractor capacity. Current symbols: `shareArenaCapacity` (live caller at `advanced-systems.ts:2053`), `DAILY_RETURN_BPS` (two tables), `competitorQueueBuForDay`. Historical stage analysis above is retained.
