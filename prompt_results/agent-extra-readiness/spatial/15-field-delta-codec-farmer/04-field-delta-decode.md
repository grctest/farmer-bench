# Stage 4 — Field delta decode

Replay must restore a byte-identical raster without mutating the base and reject geometry mismatches.

## What works

`decodeFieldDelta` (`grid-tick.ts:1248-1279`) validates base length and `gridChunks`/`chunkLens` alignment, calls `decodeDelta` to recover the packed floats, checks each `chunkLens` against `chunkCellRange`, and returns `new Float32Array(base)` with only dirty chunks overlaid — base is untouched.

## What is broken or missing for an AI agent

[runtime-probed] a successful decode left the input base unchanged (`decodeBaseImmutable=true`) and restored `dec[7]=91`; a tampered `chunkLens` is rejected before overlay by the `range.rows * range.cols !== expected` check at `:1271`.

## How to fix it

Add a permanent test for the geometry-mismatch branch using a 5 m or 10 m edge chunk, so short-chunk handling is regression-protected.

## Evidence

[source-verified] `grid-tick.ts:1248-1279`; `parallel/snapshot-delta.ts:94-124`. [runtime-probed] harness `decodeRoundTrip=true`, `decodeBaseImmutable=true`.
