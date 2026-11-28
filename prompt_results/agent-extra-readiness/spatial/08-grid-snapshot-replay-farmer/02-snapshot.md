# Stage 2 — Snapshot

`src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid:1068-1081` produces a checksummed record for a field's live grid world. `[SOURCE]`

## Behavior

- Looks up the store key `${seed}::${fieldId}` and throws when no live grid exists (`:1073-1074`).
- Delegates to `src/farmbench/engine/spatial/io.ts#snapshotGrid:42-77`, which copies all 18 `LAYER_NAMES` rasters, `tickWeight`, `tickWeightThermal`, six `runningDayQ` channels, `qDay`, dirty bits and soil bounds, then computes an FNV checksum with `grid.ts#hashCells` over the rasters (`:72-75`). `[SOURCE]`
- Adds per-cell thermal sums/counts for the zero-GDD Night fallback (`:1078-1079`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

On `F-001` (`cellM:10`, 20×81 cells = 1,620 cells, chunkCells 64), after `ensureFieldGrid` + marking all dirty and mutating `moistureMm[0] = 42`, `snapshotFieldGrid` returned a version-1 record with `checksum 'abba862b'`.

## Verdict

PASS — real state mutation is captured with a checksum; `lat.md/spatial-realism.md#Grid snapshots:33-35` holds for the capture half.
