# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that LOD coarsening is bounded, warned and replayable, or are the helpers advisory-only?

## What the source supports

- The four-phase clock and 1,460-tick year are fixed (`lat.md/simulation.md#Phase clock`; `src/farmbench/core/calendar.ts`), and the grid tick runs inside the agronomy system each phase (`src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`, live wiring per `lat.md/spatial-internals.md`).
- LOD evidence would come from `GRID_LOD_DOWNGRADE` notices and `get_grid_status.lod`. With a 256 MB cap and ≤240-acre fields, `decideLOD` never degrades (see `03-bounded-coarsening.md`), so a 365-day run produces **no LOD evidence at all**: no downgrade notice, `lodDegraded: false` on every `GridFieldStats`, `lod.ladder` always `[1,5,10]` with `degraded: false`.
- Delta evidence exists on the persistence path: every phase commit snapshots grid records and stores per-layer `grid-chunk-delta-v1` records (`src/farmbench/runner/session-commit.ts:29`, `src/farmbench/persistence/grid-snapshots.ts:53`), and `get_grid_status` exposes `deltaChecksum` + `dirtyChunkIds` from the newest snapshot (`src/farmbench/tools/registry/grid.ts`, `gridSnapshotStatus`). Replay verifies checksums (`cli/commands/replay.ts:344`).
- None of the LOD/delta outputs change a settlement or scoring input. `gridQualityFactorFor` reaches scoring, but LOD only changes raster resolution; with no downgrade there is no settlement difference to observe.

## Under the batch rules

No dispatcher probe was run (`_rerun/RULES.md`: source-only, no runtime probes, no live model). This stage is therefore assessed from source reachability, not observed output; runtime behavior is **not re-probed**.

## Verdict

**FAIL for LOD evidence** (unreachable branch ⇒ nothing to observe in a 365-day run). **PASS for delta persistence/replay evidence** (live commit + replay + tool readout), with the redundancy caveat from `07-round-trip.md`. The LOD half of the persona loop is advisory-only in practice.
