# Stage 2 — Tick

The arena system is supposed to advance once per tick with no double booking or negative capacity.

## Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Live caller | `createCompetitorSystem` returns a `TickSystem` whose system calls `advanceCompetitorArenaState` (`src/farmbench/engine/competitor-arena.ts:172-177`); registered in the dispatcher run. | source-verified |
| Executed | `advanceCompetitorArenaState` advances `lastUpdateYearIndex/Day` and rebuilds slots (`competitor-arena.ts:259-...`). | source-verified |
| Once | Tick system is invoked once per phase tick by the runner loop; state carries last-update guards. | source-verified |
| No negative | Slot `bookedUnits` capped at `ELEVATOR_DAILY_CAPACITY_UNITS` (`competitor-arena.ts:121-124`); farm booked clamped `[0, capacity]` (`:143-146`). | source-verified |
| Durable | Slots persist across the crop-year boundary with modulo-365 ids (`competitor-arena.ts:104-150`). | source-verified |
| Deterministic | Returns use the single canonical `DAILY_RETURN_BPS` table (`competitor-arena.ts:41-47`). | source-verified |

## Trace

- Engine mutation: `state.competitors.competitors[].navCents/cashCents/lastActionDay`, `elevatorSlots`.
- Scheduler caller: runner tick system from `dispatcher.ts:421`.
- Source symbols: `competitor-arena.ts#advanceCompetitorArenaState`, `#createCompetitorSystem`.
- Evidence class: source-verified.
