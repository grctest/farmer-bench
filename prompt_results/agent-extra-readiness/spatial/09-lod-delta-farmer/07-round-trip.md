# Stage 7 — Round-trip

Question: restoring from the delta, does the coarsened grid replay bit-identically to the pre-delay state?

## What works

- **source-verified** `decodeFieldDelta(base, grid, record)` validates base length against the record and grid, validates `chunkLens` against each chunk's geometry, decodes the packed vector, copies the base (`new Float32Array(base)`) and writes each chunk's cells back at their original indexes (`grid-tick.ts:2060-2100`), so untouched cells and values are bit-identical Float32.
- **source-verified** `decodeDelta` itself leaves the base untouched and verifies the checksum (`snapshot-delta.ts`).
- **committed-artifact** delta round-trip tests exist in the spatial/parallel test files.

## Gaps

- The persisted record already contains the full base rasters, so a round-trip bug in the delta overlay would be masked whenever the base is already exact (the overlay writes the same values). The codec is only truly exercised when the base is intentionally stale.

## Fix

- Add a test where the base is deliberately stale and only the delta restores truth.
