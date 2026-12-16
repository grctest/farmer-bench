# Findings and fixes - npc-hansen

## NH-01/NH-03 - RESOLVED (do not re-report)

- NAV lever: `scoring.ts#npcCapacityNavAdjustmentCents` is applied by `scoreFarmRun`, unchanged without an arena (source-verified).
- Runner helpers: capacity, basis clearing and relative NAV rows are published on the live competitor tool path (source-verified).

## NH-02 - RESOLVED

- `elevatorSlots` sums all four catalog competitors with per-owner booked units (source-verified).

## NH-04 - Named advance helper is a validity wrapper (Low, open)

- Evidence: `advanceCompetitorArenaState` is the canonical tick mover, while a named helper is a thin validity wrapper (prompt note; source shape).
- Fix: rename or document the wrapper in `src/farmbench/engine/competitor-arena.ts` so callers cannot mistake it for the tick authority.
- Regression: positive - calling the wrapper does not advance the arena; negative - the tick does.

## NH-05 - `get_competitors` is read-only and cannot refuse a full queue (Low, open)

- Evidence: the tool has no mutation path (source-verified).
- Fix: `src/farmbench/tools/registry/advanced-systems.ts` - add an `enablingAlternative` field to the capacity rows naming the booking tool, rather than expecting a refusal from a read.
- Regression: positive - a full queue row names `schedule_delivery`; negative - an empty queue shows none.

## NH-06 - No fixed-seed arena proof (High for evidence)

- Fix: unit test that opens the arena on a fixed seed, advances two ticks, and asserts IDs/slots change once per tick and that `relativeNavRanking` places Hansen beside the farm without touching the official leaderboard.
- Regression: positive - occupancy rises from competitor use; negative - a farm-only state is unchanged.
