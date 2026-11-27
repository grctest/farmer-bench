# Stage 5 — Persistence call

**Verdict: PASS.** The live caller writes the field-level `grid-chunk-delta-v1` record for every layer, keyed to the newest state snapshot.

**Doc intent.** `lat.md/persistence-formats.md#Grid snapshots`: `persistGridSnapshots` writes records bound to a snapshot; `readLatestGridSnapshots` rejects hash mismatch; `restoreGridSnapshotsForReplay` rebuilds rasters through `restoreFieldGrid` plus `decodeFieldDelta`.

**Source-verified.** `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:35-64`) calls `encodeAllLayerDeltas` (`:66-78`), which sorts `Object.keys(record.layers)` and calls `encodeRecordFieldDelta` for each of the 18 layers (`:70-77`). It stores canonical JSON with a SHA-256 `record_hash` (`:51-59`). `readLatestGridSnapshots` (`:81-109`) selects rows for the newest `state_snapshot.id` (`:112-125`), re-parses via `decodeJsonArtifact` and compares `sha256HexUtf8(canonicalStringify(...))` to the stored hash, throwing `PersistedDataError` on mismatch (`:101-106`). `snapshot-delta.ts#encodeDelta` is the shared codec invoked inside `encodeChunkSlices`.

**Runtime-probed.** Using an in-memory `node:sqlite` DB (with a `finalize()` shim): `persist.readLatest` returned 1 record with 18 deltas (one per layer) and 18 full layers; each delta had 1 dirty chunk; the record hash verified on read. `gridSnapshotStatus` surfaced the snapshot id and per-layer dirty chunk ids.

**Agent impact.** The persistence call is genuinely live and uses the field codec — the suspected "bench snapshot-delta codec is the persistence path" is **false** at the write boundary. The read boundary is where corruption enters (F-15-01).

**Fix.** None at the write boundary; keep the canonical JSON + hash verification.
