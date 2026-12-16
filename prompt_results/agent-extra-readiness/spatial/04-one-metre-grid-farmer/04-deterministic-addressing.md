# Stage 4 — Deterministic addressing

Question: are per-cell draws stable across chunk layouts and layer uses via `cellRngIndex`?

## What works

- **source-verified** `cellRngIndex(grid, cellIndex, salt)` (:151-165) validates the salt range 0..255
  and returns a chunk-local offset combined with the chunk phase `grid/<fieldId>/chunk/<id>`
  (`chunkPhase`, :139-144), so a draw is addressed by `(field, chunk, offset-in-chunk, salt)`
  rather than by iteration order.
- **source-verified** `cellOffsetInChunk = (row % 64)*64 + (col % 64)` (:125-136), so the address is
  independent of how many chunks exist or their iteration order.
- **source-verified** callers pass distinct salts per purpose (`cellRngIndex(grid, cellIndex, 10)`
  for weather in `weather-field.ts:239`), so layers do not share counters.

## Gaps

- The address depends on `grid.cols` through the row/col derivation; changing field width (a different field) changes it, which is intended, but a re-zoning that changes rows/cols would re-address existing cells.

## Fix

- None for correctness; note the address is geometry-bound in the doc.
