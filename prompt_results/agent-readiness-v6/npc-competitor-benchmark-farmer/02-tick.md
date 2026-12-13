# Stage 2 - Tick

The arena system must advance once per tick with no double booking or negative capacity.

## Trace

- **Exposed.** `createCompetitorSystem(catalog)` is a named `TickSystem` (`competitors`) wired by the runner dispatcher/facade.
- **Reachable.** The system runs every tick with the completed clock; if `state.competitors` is absent it is a no-op.
- **Executed.** `advanceCompetitorArenaState` is idempotent per day: if `lastUpdateYearIndex/Day` equal the completed clock it returns the same state. Otherwise each competitor's NAV/cash advances from `DAILY_RETURN_BPS[behaviour]` plus bounded custom-work, capacity and jitter terms, clamped at zero, and the 7-day rolling elevator slot window is rebuilt with `Math.min(capacity, sum)` and preserved farm reservations by slot id.
- **Effective.** NAV compounds deterministically; booked units per slot never exceed `ELEVATOR_DAILY_CAPACITY_UNITS` (5,000); slot ids include the year so the year boundary cannot collide.
- **Observable.** `lastUpdateYearIndex/Day` and slot rows are published; `competitorArenaSummary` aggregates them.
- **Settled.** Arena state persists across ticks and the year boundary; replay from the same seed and catalog yields the same path.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| System | - | `createCompetitorSystem` | - | every tick | - | [[src/farmbench/engine/competitor-arena.ts#createCompetitorSystem]] | source-verified |
| Advance | readout | `advanceCompetitorArenaState` | NAV/cash, slots | tick | `competitors`, `elevatorSlots` | [[src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState]] | source-verified |
| Idempotency | - | same | none on replay | tick | `lastUpdate*` | [[src/farmbench/engine/competitor-arena.ts]] | source-verified |
| Capacity bound | - | `elevatorSlots` | min(capacity, sum) | tick | slot rows | [[src/farmbench/engine/competitor-arena.ts]] | source-verified |

## Result

**Fully functional.** One advance per day, bounded capacity, no negative values. Not runtime-probed.
