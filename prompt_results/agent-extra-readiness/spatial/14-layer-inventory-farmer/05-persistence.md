# Stage 5 — Persistence

**Verdict: snapshot/restore round-trip passes; the persisted replay path corrupts clean chunks.**

**Doc intent.** `lat.md/spatial-realism.md#Grid snapshots`: "Grid state is persisted beside farm state so realism replay can restore rasters exactly"; `lat.md/spatial-internals.md#Grid IO`: `GridSnapshot` is a v1 record holding every raster, both weight arrays, all six accumulators, `qDay`, dirty bits and an FNV checksum; `lat.md/persistence-formats.md#Grid snapshots`: records use `grid-chunk-delta-v1`.

**Source-verified chain.** `snapshotGrid` (`src/farmbench/engine/spatial/io.ts:42-77`) copies every `LAYER_NAMES` raster (`:47-49`), every `QUALITY_CHANNELS` accumulator (`:50-53`), weights, `qDay`, dirty bits, and stores a `hashCells` digest. `restoreGrid` (`:80-131`) validates version, reallocates via `allocFieldGrid`, checks each array length (`:102-120`), restores dirty bits and throws on checksum mismatch (`:127-129`). `snapshotFieldGrid`/`restoreFieldGrid` (`grid-tick.ts:1068-1130`) add thermal fallback arrays and preserve LOD/close markers. `persistGridSnapshots` (`grid-snapshots.ts:35-64`) writes `grid-chunk-delta-v1` records for all layers; `readLatestGridSnapshots` (`:81-109`) verifies SHA-256. **Defect:** `restoreGridSnapshotsForReplay` (`:163-187`) restores the full raster at `:174`, then re-decodes every delta against a zero base (`:177-180`) and overwrites the layer (`:182`), zeroing clean chunks.

**Runtime-probed.** `snapshot.roundtrip`: every layer and all six channels byte-identical, checksum matched. Persistence probe: 18 layer deltas stored, record hash verified, per-layer dirty chunk ids reported. On a 4-chunk grid with only chunk 0 dirty and all cells = 77, clean cell 64 restored as **0** after `restoreGridSnapshotsForReplay` (vs 77 in the committed record). `decodeFieldDelta` with the full raster as base returned 77.

**Agent impact.** A mid-season snapshot/replay changes field truth without any checksum error — the agent can act on a silently zeroed raster, and `gridLiveChecksum` would differ from the uninterrupted run.

**Fix.** Use the restored layer as the decode base (F-14-02) and add a clean-chunk round-trip regression test.
