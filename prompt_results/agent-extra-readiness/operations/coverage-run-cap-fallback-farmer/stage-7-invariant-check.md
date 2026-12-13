# Stage 7 - Invariant check

`src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (`work-orders.ts:1406`).

## What it enforces

- `doneAcres` finite, in `[0, order.acres]` (`:1409-1415`).
- `progressPct === doneAcres/order.acres*100` within 1e-6 (`:1416-1420`).
- `doneRuns.length <= WORK_ORDER_MASK_RUN_CAP` (`:1425-1427`).
- Each run is an integer, non-empty rectangle with coordinates below the cell cap (`:1429-1447`), run area and total area below the cell cap (`:1448-1455`).
- Lexicographic ordering and full pairwise non-overlap (`:1456-1470`).
- `zoneProgress` finite and within `[0, 100]` (`:1471+`).

## Is it called after each commit?

- `advanceWorkOrder` calls it after every advance, including the zero-hours early return (`:1188`) and the final state (`:1319`).
- State-wide: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` calls it for every coverage order (`invariants.ts:174-186`), and `assertStateInvariants` runs on every tool result in `dispatcher.ts:1540` and inside `applyEffects` (`engine/effects.ts:115`). Zone commits go through `applyZoneCompletion` and the resulting state, so they are covered.

## Does it actually hold?

Source analysis says yes: the only writers of `doneRuns` are `permilleBandsForProgress` (length = zones with progress > 0, rows = zone index, cols <= 100) and `encodeMaskRuns` (guarded by the run cap), both sorted and non-overlapping by construction; `doneAcres` is the same value used for `progressPct` (`:1300`). No path was found that stores a run list over the cap.

## What is missing

- The invariant accepts run coordinates up to the cell cap but does not check them against the grid that produced them (a permille band and a cell-mask run are indistinguishable), so a corrupted mask that happens to be ordered/non-overlapping would pass. Acceptable by design (legacy tolerance, `lat.md/spatial-internals.md#Cell addressing and hashing`).
