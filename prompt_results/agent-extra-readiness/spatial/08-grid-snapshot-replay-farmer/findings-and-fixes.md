# Findings and fixes

Ranked. Commit, read and replay are live; the defects concern the delta representation and
what the resume path actually consumes.

## GS-01 (Medium) — Persisted record stores full base rasters *and* deltas

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`
  (`:40-69`), `#encodeAllLayerDeltas` (`:72-83`); comment at
  `src/farmbench/engine/spatial/grid-tick.ts:1536-1540`.
- Why: `persisted = { seed, record: { ...record, kind: 'grid-chunk-delta-v1', deltas } }`
  keeps every full layer from `snapshotFieldGrid` while also appending one delta per layer for
  the dirty chunks. The delta data is a copy of values already in the base, so the row grows
  instead of shrinking. The comment "base rasters retained only for clean chunks" is not what
  the code does, and `lat.md/persistence-formats.md:55` describes the wire format as deltas
  without noting the retained base.
- Fix: before storing, blank the dirty-chunk cells in the base layers (restore fills them from
  `chunkLens`), or drop `deltas` and store the base only. If deltas are kept, make
  `restoreFieldGrid` require and apply them.
- Regression scenario:
  - Positive: a record with one dirty chunk stores fewer bytes than the full snapshot and
    restores to the identical checksum.
  - Negative: a record whose delta is corrupted fails `assertRestoredGridChecksum` instead of
    silently restoring from the base.

## GS-02 (Low) — Resume path restores base but never applies or verifies deltas

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts#createSession` (`:399-402`),
  `src/farmbench/cli/commands/replay.ts:222-232` and `:344`,
  `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` (`:228-267`).
- Why: `createSession` loops `restoreFieldGrid(record, seed, gridWorld)` only. The
  delta-decoding path (`decodeFieldDelta` + `assertRestoredGridChecksum`) lives in
  `restoreGridSnapshotsForReplay`, which is called only for the non-resume report's checksum,
  not for the session that is actually advanced. Today this is masked by GS-01 (base is full),
  but if GS-01 is fixed the resume would silently lose dirty-chunk updates.
- Fix: restore through one shared helper that applies deltas and verifies checksums, and use it
  in both `createSession` and the replay report.
- Regression scenario:
  - Positive: resume from a delta-only record reproduces the same `gridLiveChecksum` as the
    uninterrupted run.
  - Negative: tampering one delta chunk makes the resume fail loudly.

## GS-03 (Low) — `encodeFieldDelta` has no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (`:1518`).
- Why: `rg encodeFieldDelta src` returns only the definition; persistence uses
  `encodeRecordFieldDelta` (`grid-snapshots.ts:78`).
- Fix: delete it or route the persistence encoder through it when a live world is available.
- Regression scenario:
  - Positive: the two encoders produce identical `GridChunkDelta` for the same dirty chunks.
  - Negative: a stale dirty set changes the payload.

## GS-04 (Low) — No dispatchable replay/restore tool for the agent

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/grid.ts` (only `get_grid_status`);
  `src/farmbench/cli/commands/replay.ts`.
- Why: the persona acts through tools, but replay/restore is an operator CLI path; the only grid tool reads metadata. An agent mid-season cannot restore a persisted grid through the tool surface.
- Fix: expose a read-only `get_grid_status` field set plus a guarded `replay_grid_snapshot`
  tool (or document that replay is operator-only and out of the agent loop).
- Regression scenario:
  - Positive: an agent can list snapshots and replay one to an equal state hash.
  - Negative: replaying a non-existent snapshot id returns a typed error.
