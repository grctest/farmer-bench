# Stage 6 — Cell addressing

Strip rows/cols index `row * cols + col` cells and are covered by the layer hash. `[SOURCE]`

## Source

`grid-tick.ts#closeNightChunks:710-716` walks `strip.startRow + rowIndex` and `strip.startCol + colIndex`, then pushes `row * entry.field.grid.cols + col` into the zone's cached cell list. `src/farmbench/engine/spatial/grid.ts#gridGeometryFor` is the single geometry authority; `#chunkOfCell` / `#cellOffsetInChunk` split the linear index into chunk id and offset. `[SOURCE]`

`hashCells` folds chunk-ordered cells into the checksum used by `io.ts#snapshotGrid:72-75`, `grid-tick.ts#refreshChecksum:451-458` and `#gridLiveChecksum:209-230`, so a mis-indexed strip write changes the live checksum immediately. `[SOURCE]`

## Verdict

PASS — addressing and hashing are consistent with `lat.md/spatial-internals.md#Cell addressing and hashing:19-21`.
