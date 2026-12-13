# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that geometry is correct, or is it only asserted in tests?

## What the source supports (no probe run)

Under `_rerun/RULES.md` this batch is source-only; no smoke run or test file was executed, so this is a reachability assessment. Runtime behavior is **not re-probed**.

- The only runtime evidence an agent can gather is `get_grid_status`: strip row ranges, covered cells and `headlandRows` (`src/farmbench/tools/registry/grid.ts:57-101`), plus zone moisture means from the rollup cache and `qDayByZone`/`fieldQDay` from `lastGridTickStats`.
- That evidence would show *a* partition, not the *correct* one: the tool prints row bands while the coverage subsystem works column slices (`src/farmbench/engine/scheduler/work-orders.ts:974-1003`). An agent comparing zone progress from a column-sliced work order against the row-band `qDayByZone` would see disagreement and no way to tell which is authoritative.
- Settlement impact: zone means reach `state.gridQuality` (`grid-tick.ts:1226-1232`), which is read only by whole-field settlement (`gridQualityFactorFor` callers) and the explain view; zoned settlement ignores it (see the parallel finding in prompt 11). Geometry errors therefore do not move NAV on the zoned path, but they do corrupt published zone telemetry and any future settlement wiring.
- Tests are the only place the partition is checked; no runtime invariant compares strip cells to coverage columns.

## Verdict

**FAIL for runtime evidence.** A seeded year can display the geometry but cannot validate it; correctness is asserted in tests, and the two live geometries disagree by construction.
