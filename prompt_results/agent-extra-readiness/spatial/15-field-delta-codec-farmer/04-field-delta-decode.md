# Stage 4 — Field delta decode

**Verdict: PASS for the codec in isolation — byte-identical overlay, base untouched, geometry/checksum mismatches rejected.**

**Doc intent.** `lat.md/spatial-internals.md#Delta encoding`: `decodeDelta` verifies the checksum before overlaying onto a copy of the base, leaving the base untouched; `lat.md/spatial-realism.md#Grid snapshots`: explicit `chunkLens` are authoritative on restore through `decodeFieldDelta`.

**Source-verified.** `decodeFieldDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1248-1279`) checks `base.length === record.cells === grid.cells` (`:1253-1255`) and `gridChunks.length === chunkLens.length` (`:1256-1258`), sums expected lengths, calls `decodeDelta(new Float32Array(total), record.delta)` (`:1260`), copies the base with `new Float32Array(base)` (`:1261`), re-checks per-chunk geometry `range.rows*range.cols === expected` (`:1268-1273`), and overlays cells in `cellsOfChunk` order (`:1274-1276`). The inner `decodeDelta` (`parallel/snapshot-delta.ts:94-124`) verifies FNV-1a before overlay and never mutates `base`.

**Runtime-probed.** A record produced by `encodeFieldDelta` round-tripped byte-identically (`decodeFieldDelta.roundtrip true`). A tampered `chunkLens` (one element +1) threw `"delta cells mismatch"`; a separate geometry mismatch path exists at `:1271`. The original base buffer was unchanged after decode. A **zero base** at the clean chunk returned 0 instead of the committed 77 — the bug is in the caller, not in `decodeFieldDelta`.

**Agent impact.** The decoder is trustworthy if given the right base; replay gives it the wrong base (F-15-01).

**Fix.** No decoder change; fix `restoreGridSnapshotsForReplay` and add a test asserting `base` immutability plus clean-cell preservation.
