# Findings and fixes - npc-orchard

## NO-01/NO-02/NO-03 - RESOLVED (do not re-report)

- Arena NAV adjustment is applied by `scoreFarmRun`; capacity/basis/relative-NAV rows are on the live tool path (source-verified).

## NO-04 - RESOLVED

- `elevatorSlots` sums all four catalog rows with per-owner booked units (source-verified).

## NO-05 - No fixed-seed orchard-arena proof (High for evidence)

- Fix: unit test with the arena open on a fixed seed asserting the orchard's booked units rise once per tick and the farm's available elevator capacity falls correspondingly; a second case asserts `relativeNavRanking` keeps the NPC out of the official board.
- Regression: positive - occupancy reduces capacity; negative - a closed arena is bit-identical.

## NO-06 - Capacity magnitude is provisional (Medium)

- Evidence: competitor acres/crew/percent rows are estimate/low provenance (committed-artifact).
- Fix: calibrate `contractor_capacity_pct` against the contractor pool in `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` and register the band.
