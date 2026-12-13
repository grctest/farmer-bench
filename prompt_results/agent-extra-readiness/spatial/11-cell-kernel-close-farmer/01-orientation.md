# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see grid geometry, per-cell quality channels and the last closed day before it acts?

## What the source shows

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts#gridToolEntries` → `liveGridSummary`) exposes per field: `cellM`, archive `checksum`, `liveChecksum`, field moisture mean, per-zone moisture means, `lastNightClosed`, zone strips/headland rows, rollup-cache scope/version/bumps and an `lod` block with `estMB`, cells, chunks, dirty counts, `fieldQDay`, `qDayByZone` and `tickChecksum`.
- `lastNightClosed` is written at every Night close in `applyGridTickToState` (`src/farmbench/engine/spatial/grid-tick.ts:1216-1224`).
- Per-cell quality channels are **not** exposed: there is no tool read of `qDay` per cell or of the six running accumulators. Only zone means and the field mean are published (`closeNightChunks` → `qDayRollup`, `grid-tick.ts:1060-1078`).
- The `lod` block's `fieldQDay`/`qDayByZone` come from `lastGridTickStats()` (`registry/grid.ts`), which reads the module-global `lastStats` when no world is passed (`grid-tick.ts:287-291`) — see `07-live-versus-diagnostic.md`.

## Verdict

**Partial.** Geometry, checksums, zone means and the last closed day are visible; per-cell quality channels are not. Orientation is enough to see that a close happened, not to audit individual cells.
