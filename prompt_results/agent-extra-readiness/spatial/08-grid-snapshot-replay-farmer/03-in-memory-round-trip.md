# 3 — In-memory round-trip

`restoreFieldGrid` restores byte-identical rasters and dirty bits and rejects a tampered checksum.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid:1091-1130` calls `io.ts#restoreGrid:80-131`, which refuses non-version-1 snapshots, allocates fresh rasters with stored soil bounds, validates every layer/accumulator length, restores `DirtyChunks`, and throws `RangeError('grid snapshot checksum mismatch')` if recomputed `hashCells` differs. `restoreFieldGrid` also restores thermal arrays (neutral zeros for legacy records), reuses the existing entry's LOD warning flags and `lastNightClosed` marker, and stores the entry under `seed::fieldId`.
- `[PROBE]` Restoring the probe snapshot into a fresh `createGridWorld()`: `checksumEqual:true`, `rasterBitIdentical:true` (every Float32 equal via `Object.is`), `dirtyBitsEqual:true`, `lodWarnedReused:true`. Tampering one `moistureMm` value before restore threw `grid snapshot checksum mismatch`.
- `[SOURCE]` `readLatestGridSnapshots` also verifies a SHA-256 `record_hash` on the persisted JSON (`persistence/grid-snapshots.ts:96-108`), a separate integrity layer from the raster checksum.

**Works:** in-memory fidelity and tamper detection are runtime-proven. **Broken for an agent:** the only live caller path is CLI replay/reporting and session resume options that no production caller supplies (stage 7). **Fix:** wire `createSession(..., {gridSnapshots})` from a `resume_run` CLI path so the verified in-memory restore is exercised during a real season, not just a report.
