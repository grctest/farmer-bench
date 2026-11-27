# Stage 5 — Persistence

## Question

Take a snapshot; are all layers and channels written and restored byte-for-byte?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid snapshots` (lines 25–29) says `[[src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid]]` and `#restoreFieldGrid` "round-trip a field with a checksum". `lat.md/persistence-formats.md#Grid snapshots` (31–35) says `[[src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots]]` writes records bound to a snapshot and `readLatestGridSnapshots` restores the newest. `lat.md/runner-internals.md#Concurrency and commit helpers` names `[[src/farmbench/runner/session-commit.ts#snapshotSessionGrid]]`.

## What works

- The record shape is complete: `snapshotGrid` (`io.ts:41-76`) serializes all 18 `LAYER_NAMES`, all 6 `QUALITY_CHANNELS`, both weights, `qDay`, dirty bits, soil scalars, and a checksum; `snapshotFieldGrid` (`grid-tick.ts:914-927`) appends `thermalUnweighted`/`thermalCount`.
- The write path is live end-to-end: `commitSessionPhase` (`session-commit.ts:61-94`) calls `snapshotSessionGrid` (lines 21–36) → `snapshotFieldGrid` → `RunStore.commitPhase` → `writeSnapshotImpl` (`snapshot-storage.ts:64-99`) → `persistGridSnapshots` (`grid-snapshots.ts:9-33`), which canonical-stringifies each record and stores a SHA-256 digest. `readLatestGridSnapshots` (`grid-snapshots.ts:36-73`) re-verifies that digest on read. Restore is wired into sessions by `createSession` (`dispatcher.ts:382-385`) via `restoreFieldGrid`.
- Probe A confirmed a byte-for-byte round-trip: 18 layer keys matching `LAYER_NAMES`, 6 channel keys matching `QUALITY_CHANNELS`, `hasThermalFallback: true`, restored checksum `b3d52505` identical to the source, 161,800 restored cells; tampering `phosphorusKgHa` was rejected.

## What is broken or missing for an AI agent

- **Persistence preserves what advancement never produces.** The six `q*` layers and the 10 dormant soil layers are written and restored faithfully — at their seed/zero values. Probe B's year snapshot round-trip would be "identical" while every dormant layer stays inert. Byte-fidelity is not evidence of liveness.
- **The record-level checksum does not protect the live quality arrays** (stage 4): `runningDayQ`, `qDay`, weights and thermal fallback arrays are stored but excluded from `hashCells`. The SHA-256 over the canonical JSON in `persistGridSnapshots` protects the stored bytes, but `restoreFieldGrid`'s own checksum gate lets a caller-supplied tampered record with altered `runningDayQ`/`qDay` through — the in-memory guard is what an agent relies on when restoring a grid directly.
- **PRUNE deletes grid rows at retention boundaries** (`snapshot-storage.ts:55`) but there is no public tool to read a restored grid's layers: `restoreFieldGrid` is engine-side only, and `get_grid_status` can only show the currently resident world. An agent cannot independently audit a persisted year.
- **`GridSnapshot.version` is still `1`** (`io.ts:22`) even though `GridTickSnapshot` adds two arrays; `restoreFieldGrid` tolerates their absence via a neutral fallback (`grid-tick.ts:943-951`), so an old record silently restores with degraded zero-GDD behavior instead of failing closed.

## Fix

1. Include all live arrays in the `hashCells` digest and bump `GridSnapshot.version` to 2 (stage 4).
2. Add a read-only `get_grid_snapshot` tool that loads `readLatestGridSnapshots(db, runId)` for the agent's run and reports inventory keys + per-layer/channel checksums, so persistence is auditable through the public surface.
3. Add a seed-1 snapshot test that asserts every declared layer/channel is present with a non-neutral value after a year, not just that keys exist and checksums match.

## Evidence citations

`src/farmbench/engine/spatial/io.ts#snapshotGrid:41-76`, `#restoreGrid:79-130`; `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid:914-927`, `#restoreFieldGrid:937-976`; `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-36`, `#commitSessionPhase:61-94`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:64-99`; `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:9-33`, `#readLatestGridSnapshots:36-73`; `lat.md/persistence-formats.md#Grid snapshots:31-35`; probes `probe.ts#snapshot-1m/snapshot-tamper`, `probe2.ts#checksum-scope`.
