# 7 — Round-trip

Decoded deltas restore bit-identically to the pre-delay grid, including the coarsened/edge-chunk cases the codec was designed for.

- `[PROBE]` `decodeDelta(prev, encodeDelta(curr, [0,6], 64))` equaled `curr` element-wise under `Object.is`; base `prev` unchanged; checksum mismatch rejection is enforced in `decodeDelta:109-110`.
- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta:1248-1279` verifies lengths, `chunkLens` alignment, and per-chunk geometry (`range.rows * range.cols === expected`, `:1271-1273`) before writing into a copy. `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay:163-187` uses `restoreFieldGrid` for base rasters then `decodeFieldDelta` for each dirty layer; the prompt-08 probe confirmed `persistedChecksumEqualsLive:true`.
- `[SOURCE]` Coarsening does not change the codec: `ensureFieldGrid:409-415` allocates at `decision.cellM`; `gridGeometryFor` derives chunk geometry from that cell size, and `encodeChunkSlices`/`decodeFieldDelta` both use the same `GridRef`, so a 5 m or 10 m grid restores through identical logic (deduced from source; no 5 m persisted replay was run in this audit).
- `[SOURCE]` `restoreFieldGrid:1098-1125` restores thermal accumulators and reuses LOD warning flags/`lastNightClosed`, so a resumed coarsened grid doesn't re-warn or re-close a day.

**Works:** deterministic, checksum-verified round-trip with explicit edge geometry. **Broken for an agent:** no tool emits a "coarsened replay equal" verdict; the evidence is in unit tests and CLI replay checksum only. **Fix:** add a `verify_grid_replay` tool comparing `gridLiveChecksum` before snapshot and after restore, with `cellM` and delta checksums, and expose it in `farmbench replay` output.
