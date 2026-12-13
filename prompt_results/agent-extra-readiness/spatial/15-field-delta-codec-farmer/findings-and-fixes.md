# Findings and fixes (15 — Field-delta codec farmer)

Severity counts: **0 high, 3 medium, 2 low**. Source-only audit; runtime not re-probed.

---

## MEDIUM-1 — `encodeFieldDelta` has no live caller

**Evidence.** `src/farmbench/engine/spatial/grid-tick.ts:1613` defines the live-entry encoder; `rg` finds references only in `tests/unit/engine/grid-tick-wiring.test.ts:438` and `tests/unit/engine/p1-spatial-realism.test.ts:220`. Persistence uses `encodeRecordFieldDelta` instead (`src/farmbench/persistence/grid-snapshots.ts:75-84`).

**Impact.** The documented encoder is not the one persistence exercises; its tests give false confidence about the live record path. `lat.md/spatial-internals.md#Delta encoding` names the live field delta without distinguishing the two entry points.

**Fix.** Either have `snapshotSessionGrid` use `encodeFieldDelta` for the live world (and keep `encodeRecordFieldDelta` for replay of persisted records), or remove `encodeFieldDelta` and update the docs/tests to target `encodeRecordFieldDelta`.

---

## MEDIUM-2 — Replay codec is not used on session resume

**Evidence.** `createSession` restores `options.gridSnapshots` with `restoreFieldGrid` only (`src/farmbench/runner/dispatcher.ts:410-413`); the delta overlay (`decodeFieldDelta`) is only in `restoreGridSnapshotsForReplay` (`src/farmbench/persistence/grid-snapshots.ts:243-252`), reached from `src/farmbench/cli/commands/replay.ts:344`.

**Impact.** The "live GridChunkDelta replay codec is what persistence uses" lens holds for CLI replay but not for the agent's resume path. It is currently harmless only because the base rasters are stored in full; trimming the base would silently lose dirty chunks on resume.

**Fix.** Route session resume through `restoreGridSnapshotsForReplay` (or a shared restore helper) so both paths exercise the same codec, and add a source-level assertion that every persisted record is restored through the delta overlay.

---

## MEDIUM-3 — Deltas are redundant over a full base snapshot

**Evidence.** `persistGridSnapshots` stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }`, where `record.layers` is the complete raster set (`src/farmbench/persistence/grid-snapshots.ts:57-70`); deltas are encoded from that same record (`grid-snapshots.ts:75-84`). Restore applies the base first, then overlays identical values (`grid-snapshots.ts:243-252`).

**Impact.** No storage savings and no independent proof that a delta reconstructs state: the replay passes even if the delta is ignored or encodes the wrong chunk set. The `GridDeltaSnapshotRecord` comment ("base rasters retained only for clean chunks") is false.

**Fix.** Persist the base only for clean chunks (or against the previous snapshot) and reconstruct dirty chunks exclusively from deltas, with a checksum of the reconstructed raster; otherwise remove the deltas and fix the comment.

---

## LOW-1 — Delta header unauthenticated and payload length unchecked

**Evidence.** `encodeDelta` checksums only payload bytes (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:89`, `127-134`); `decodeDelta` validates `cells` and payload checksum but not sorted/unique/in-range `dirtyChunks` or payload float count against chunk spans (`snapshot-delta.ts:98-122`); `decodeFieldDelta` ignores the inner `dirtyChunks` (`grid-tick.ts:1664-1705`).

**Impact.** A tampered header with an intact payload silently misplaces values; a short payload zero-fills. The outer `checksumV2` catches it on the persisted path, not for standalone codec users.

**Fix.** Checksum the canonical record (header + payload), validate chunk ids on both ends, and assert decoded floats equal the expected span total.

---

## LOW-2: `get_grid_status` does not expose the codec's geometry

**Evidence.** `src/farmbench/tools/registry/grid.ts:195-235` reports snapshot id, layer, delta checksum and dirty chunk ids, but not `cellsPerChunk`, `chunkLens`, the inner `GridDelta.checksum` or the record hash. The full record hash is verified on read (`src/farmbench/persistence/grid-snapshots.ts:131-160`) but not shown.

**Impact.** A lost or mis-sized chunk can only be inferred by comparing dirty ids to the snapshot's dirty bits, which are not exposed.

**Fix.** Add `cellsPerChunk`, the per-layer `chunkLens` total and the record hash to `snapshotLayers`, or expose a `get_grid_delta` diagnostic tool that returns the decoded and expected cell counts.
