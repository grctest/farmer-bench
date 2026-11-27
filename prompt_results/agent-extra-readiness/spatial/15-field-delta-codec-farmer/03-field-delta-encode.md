# Stage 3 — Field delta encode

**Verdict: PASS for deterministic packing; the exported `encodeFieldDelta` is unwired.**

**Doc intent.** `lat.md/spatial-realism.md#Grid snapshots`: the tick produces `grid-chunk-delta-v1` with explicit `chunkLens` so short edge chunks restore correctly; `lat.md/spatial-internals.md#Delta encoding`: sorted chunks, little-endian Float32, base64, FNV-1a.

**Source-verified.** `encodeFieldDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1186-1210`) resolves the live world entry, takes `entry.dirty.dirtyList()` (sorted by `DirtyChunks.dirtyList`, `grid.ts:257-263`), and delegates to `encodeChunkSlices` (`:1160-1183`). That helper computes `chunkLens` from `chunkCellRange` (`:1168-1171`), packs cells in sorted chunk order (`:1175-1179`) and calls the shared `encodeDelta(packed, [0], total)` (`:1181`). `encodeRecordFieldDelta` (`:1217-1245`) applies the same helper to a persisted `GridSnapshot`. Persistence calls the latter (`grid-snapshots.ts:73`); `encodeFieldDelta` appears only in tests.

**Runtime-probed.** `encodeFieldDelta` record: `kind:'grid-chunk-delta-v1'`, `layer:'phosphorusKgHa'`, `gridChunks:[0]`, `chunkLens:[1024]`, inner `delta.kind:'grid-delta-v1'`. Encoding the same record twice is deterministic (sorted ids, no timestamps/wall-clock in `snapshot-delta.ts:48-91`).

**Agent impact.** The wire record is correct and deterministic; the risk is maintenance — a change to the live-world helper would never reach persisted data (F-15-02).

**Fix.** Unify the two encoders behind one exported entry point used by both the live world and persistence.
