# Findings and fixes

Ranked. No Critical or High findings: the rollup chain is live and acreage-weighted.

## ZR-01 (Low) — `qDayForCell` is a published helper with no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell`
  (`:1164`).
- Why: the design docs describe `qDayForCell` as the per-cell quality input to the rollup,
  but nothing in `src/farmbench` calls it. The live Night close uses
  `src/farmbench/engine/spatial/kernels.ts#closeDayCell` (`:271`) from
  `src/farmbench/engine/spatial/grid-tick.ts:969`. Worse, `qDayForCell` with no
  sensitivities uses equal `1/6` weights, while the live close uses `DEFAULT_SENSITIVITIES`,
  so the two would disagree if the dead one were revived.
- Fix: either delete `qDayForCell` and update `lat.md/spatial-internals.md:65`, or make
  `closeDayCell` delegate to it with `DEFAULT_SENSITIVITIES` so there is one authority.
- Regression scenario:
  - Positive: a uniform zone yields the same `qDay` from `closeDayCell` and the single
    authority.
  - Negative: a cell with one failed channel yields a lower `qDay` than the equal-weight
    blend, proving the sensitivity weights are applied.

## ZR-02 (Medium) — grid telemetry is process-global, not session-scoped

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats`
  (`:274-279`) consumed by `src/farmbench/tools/registry/grid.ts` (`:95`, `:117-119`).
- Why: `lastStats` is one module-global array assigned at the end of every
  `applyGridTickToState`. Two sessions (worlds) ticking in one process overwrite each other,
  so `get_grid_status` can report another run's `fieldQDay`, `qDayByZone` and checksum even
  though the raster world is per-session.
- Fix: store the last stats on `GridWorld` (e.g. `world.lastStats`) and have
  `lastGridTickStats(world?)` read it; or have the grid tool read `state.gridQuality`
  directly for `qDayByZone` and only use stats for LOD/dirty-chunk counters.
- Regression scenario:
  - Positive: two sessions with different field quality each read their own values.
  - Negative: interleaving a tick in session A then reading session B returns B's values
    (currently returns A's).
