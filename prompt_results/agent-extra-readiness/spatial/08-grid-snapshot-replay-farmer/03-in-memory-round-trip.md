# Stage 3 — In-memory round-trip

Question: does `restoreFieldGrid` restore byte-identical rasters and reject a tampered checksum?

## What works

- **source-verified** `spatial/io.ts#restoreGrid` rejects any non-version-1 snapshot, allocates fresh rasters with the stored soil bounds, validates each array's length against the cell count, restores dirty bits, and throws `RangeError` when the recomputed checksum (v2 when present, legacy otherwise) differs (`spatial-internals.md#Grid IO`; `grid-tick.ts#restoreFieldGrid` wraps it for the live world).
- **source-verified** `persistence/grid-snapshots.ts#assertRestoredGridChecksum` re-verifies the overlaid layers against the record's stored checksum on the replay path (:163-200).
- **committed-artifact** grid snapshot round-trip and tamper rejection are covered by engine tests.

## Gaps

- The checksum is FNV-based (not cryptographic), so a deliberate collision could forge a record; the persisted `record_hash` (sha256) is the stronger integrity check and is only applied in SQLite reads.

## Fix

- Use the sha256 record hash for in-memory verification too, or document FNV as a corruption check only.
