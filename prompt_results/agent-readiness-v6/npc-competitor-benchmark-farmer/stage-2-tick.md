# Stage 2 — Tick

**Verdict:** Fully functional. `createCompetitorSystem.run` advances NAV/cash once per simulation day, refreshes the rolling elevator window, and is idempotent on a repeated completed clock.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Once-per-day tick | `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem:159`, guard `:169-174` | source-verified | pass |
| Deterministic return | `competitor-arena.ts:191-201` (jitter + bps, no farm state) | source-verified | pass |
| No duplicate booking | `elevatorSlots` rebuilds 7-day window, preserves `farmBookedUnits` (`:104-137`) | source-verified | pass |
| Validity advance helper | `competitor-arena.ts#advanceCompetitorArenaState:288` | source-verified | pass |

## Complete trace

- **Exposed:** tick system registered in the system list; no competing tick writer.
- **Reachable:** runs only when arena exists and day advances.
- **Executed:** one NAV/cash update per competitor; `lastUpdateDay` prevents double tick.
- **Effective:** NAV moves by seeded bps; no negative capacity introduced.
- **Observable/recoverable:** arena summary discloses `lastUpdate` and booked units.
- **Settled/durable:** rolling slots survive the crop-year boundary via modulo-365 ids.
- **Repeatable/economical:** deterministic under replay; no harness fault source-identified.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `shareArenaCapacity` (live caller at `advanced-systems.ts:2053`), `DAILY_RETURN_BPS` (two tables), `competitorQueueBuForDay`. Historical stage analysis above is retained.
