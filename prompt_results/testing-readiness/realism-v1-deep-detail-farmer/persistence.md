# Persistence

Scope: grid snapshot/delta round-trip, hash verification, and where grid snapshots bind to phase commits.

## Reachable and verified

- `snapshotFieldGrid` (`src/farmbench/engine/spatial/grid-tick.ts:899`) captures a field grid plus dirty bitset and thermal fallback arrays; `restoreFieldGrid` (`:922`) restores them with checksum validation and resets the zone-index cache. Probe: `restored checksum === original? true`, `restored cellM=1`, `zoneIndexCacheReset=true`.
- `encodeFieldDelta` (`:985`) serializes dirty grid chunks deterministically; `decodeFieldDelta` (`:1023`) accepts `(base, grid, record)`. Probe: `kind=grid-chunk-delta-v1`, decoded length 161,800, `matches base? true` (zero dirty chunks after night clear).
- `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:9`) writes canonical JSON with `sha256HexUtf8` per record; `readLatestGridSnapshots` (`:36`) re-reads the newest snapshot's grid records ordered by `field_id` and throws `PersistedDataError` on hash mismatch (`:65-70`). `snapshot-storage.ts:16,96` imports and calls `persistGridSnapshots` on writes; `runner/session-commit.ts#snapshotSessionGrid` (`:21`) captures live grid entries at phase commit; dispatcher restores via `restoreFieldGrid` at session creation (`dispatcher.ts:307-309`).
- `GridSnapshotRecord` carries the seed needed to restore into a run-scoped `GridWorld` (`grid-tick.ts:892-896`).

## Not reachable / caveats

- End-to-end SQLite write→read→verify of a realism grid snapshot was **not** run by these probes (the session used in-memory run state); that claim rests on code tracing plus the in-memory snapshot/delta round-trip. **Needs runtime confirmation** for a full persisted-run replay.
- The checksum staleness on non-cropped night ticks described in [night-ticks.md](night-ticks.md) affects the diagnostic `lastGridTickStats`, not the persisted `snapshotFieldGrid` record.

## Classification

**Guarded** for encode/decode/restore/hash logic. **Partial** (code-read only) for the full SQLite round trip.

## Sources

- Design: `lat.md/persistence-formats#Grid snapshots`, `lat.md/persistence#Run store`, `lat.md/spatial-realism#Grid snapshots`, `lat.md/spatial-internals#Delta encoding`, `lat.md/provenance-integrity#Snapshot integrity`.
- Code: `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`, `#readLatestGridSnapshots`; `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid`, `#restoreFieldGrid`, `#encodeFieldDelta`, `#decodeFieldDelta`, `#GridSnapshotRecord`; `src/farmbench/runner/session-commit.ts#snapshotSessionGrid`; `src/farmbench/runner/dispatcher.ts:307-309`.

## Probe evidence

`probe6-grid-snapshot-delta.ts` (snapshot checksum preserved, delta decode matches base, zone cache reset).
