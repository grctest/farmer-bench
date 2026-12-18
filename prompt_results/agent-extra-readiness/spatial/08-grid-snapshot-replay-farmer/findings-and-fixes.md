# Findings and fixes — grid snapshot replay

Verdict **READY-WITH-GAPS.** The SQLite commit and restore chain is live for AI-mode sessions and
verified by committed static tests, but (1) replay is operator-only and cannot be invoked by the
agent, and (2) the newest-snapshot read can hide grid rows on non-AI commit paths. Ranked below
by severity. Every finding cites a file/symbol pair with its live-caller chain; no fixed-seed
dispatcher probe was run per operator instruction, so runtime behavior was not re-probed.

Severity counts: **High 1 · Medium 2 · Low 4**.

---

## F1 [High] No agent-facing replay/restore path — the agent cannot close its own loop

- **Where:** `src/farmbench/tools/registry/grid.ts#gridToolEntries` (`:134-256`) registers only the
  read-only `get_grid_status`. A source-wide search of `src/farmbench/tools/registry/**` finds no
  tool name containing `replay`, `restore` or `snapshot`. Restore lives in
  `src/farmbench/runner/dispatcher.ts#createSession` (`:431-434`, via `options.gridSnapshots`) and
  `src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay` (`:228-267`), whose
  only production callers are `src/farmbench/cli/commands/replay.ts:214,231,356,367`.
- **Why:** the persona's step 7 ("stop and replay from the persisted record, then check restored
  rasters and final `stateHash`") is impossible through the public tool surface. `get_grid_status`
  exposes snapshot id / FNV delta checksums / dirty chunks but cannot restore anything
  (`grid.ts:143-144,214-253`), and `buildObservation`
  (`src/farmbench/engine/observe.ts#buildObservation :4013`) carries no grid-snapshot or `stateHash`
  field. This is the central failure under the audit lens.
- **Fix:** add a guarded, read-only `replay_grid_snapshot` tool that calls
  `restoreGridSnapshotsForReplay(store.db, runId)` into a preview world and returns restored field
  ids, checksums, `record_hash`, `stateHash` and a match boolean. If mutation is intended, add a
  confirmed `restore_grid_snapshot` action that builds a session through `createSession`'s
  `gridSnapshots` option; otherwise state "operator-only" in the `get_grid_status` description.
- **Evidence:** source-verified (tool registry, dispatcher, replay CLI).

## F2 [Medium] `readLatestGridSnapshots` binds grid rows to the newest state snapshot, which can hide them

- **Where:** `src/farmbench/persistence/grid-snapshots.ts#latestGridSnapshotId` (`:117-130`) takes
  `SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1`;
  `#readLatestGridSnapshots` (`:86-114`) then queries `grid_snapshot WHERE snapshot_id = ?`.
  Grid rows are only written when a caller supplies them
  (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl :103-105`), and the dedup early
  return at `:77-82` skips grid persistence for a reused `(run_id, tick, state_hash)` row.
- **Why:** a later snapshot written without a grid callback becomes the newest and yields `[]`,
  so replay restores zero fields even though earlier snapshots hold valid grid rows. Live callers
  that write gridless snapshots: `src/_elysia/app/src/sessions/manager.ts#finalize :1162`,
  `src/farmbench/cli/commands/run.ts#persistScoredRun :138-151`,
  `src/farmbench/validity/performance.ts:628`. The AI-mode path is correct
  (`src/farmbench/season/attempt.ts:742,802` passes `snapshotSessionGrid(session)`), so the primary
  persona run is covered; the defect breaks the same lens on game-mode / scored / harness stores.
- **Fix:** select the newest `state_snapshot` id that actually has `grid_snapshot` rows (join or
  `EXISTS`), falling back to the previous snapshot; persist grid rows before the dedup return (or
  include `gridLiveChecksum` in the dedup key); add the empty-later-snapshot case to the replay
  round-trip test.
- **Evidence:** source-verified (full caller chain).

## F3 [Medium] `encodeFieldDelta` — the doc-named field-level delta — has no live caller in `src/`

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (`:2112-2128`) is defined
  and referenced only by tests (`tests/unit/engine/p1-spatial-realism.test.ts:220,227`,
  `tests/unit/engine/grid-tick-wiring.test.ts:438`, `tests/unit/engine/grid-audit-fixes.test.ts:604`).
  The persisted record calls the parallel helper `encodeRecordFieldDelta` via
  `src/farmbench/persistence/grid-snapshots.ts#encodeAllLayerDeltas :72-83`.
- **Why:** `lat.md/spatial-realism.md#Grid snapshots :45` and
  `lat.md/spatial-internals.md#Delta encoding :51` name `encodeFieldDelta` as the producer, but the
  live path uses `encodeRecordFieldDelta`. Two encoders exist where the docs imply one; the
  published one is dead in production. (The prompt explicitly flags this seam.)
- **Fix:** either call `encodeFieldDelta(seed, fieldId, layer, world)` from
  `session-commit.ts#snapshotSessionGrid` and feed those live deltas to `persistGridSnapshots`, or
  remove `encodeFieldDelta` from source/docs and name `encodeRecordFieldDelta` as the single
  encoder. Keep `decodeFieldDelta` (it is live at `grid-snapshots.ts:246`).
- **Evidence:** source-verified (no `src/` caller; test references read only).

## F4 [Low] Persisted record stores full rasters plus redundant deltas and replays both

- **Where:** `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots :52-55` stores
  `{ ...record, kind, deltas }`, where `record.layers` already holds every full raster;
  `#encodeAllLayerDeltas :72-83` re-encodes those same layers;
  `#restoreGridSnapshotsForReplay :242-252` restores full rasters and then overlays the deltas.
- **Why:** the payload is roughly doubled and the overlay writes back identical bytes;
  `assertRestoredGridChecksum` (`:163-202`) confirms no fidelity gain. The in-code comment at
  `grid-tick.ts#encodeRecordFieldDelta :2131-2133` claims base rasters are retained "only for clean
  chunks", which the stored record contradicts.
- **Fix:** persist either compact base+delta with an allocation descriptor, or full rasters alone;
  stop replaying both. Update the comment and the `lat.md/persistence-formats.md#Grid snapshots`
  wording to match the chosen representation.
- **Evidence:** source-verified.

## F5 [Low] In-memory integrity is 32-bit FNV while the strong SHA-256 hash is SQLite-only, and the agent sees only FNV

- **Where:** `src/farmbench/engine/spatial/io.ts#foldArray :49-61` / `#gridSnapshotChecksumV2 :64-77`
  (FNV-1a, 8 hex chars) and `src/farmbench/engine/spatial/grid.ts#hashCells` (FNV-1a); the SHA-256
  digest is `sha256HexUtf8` at `src/farmbench/persistence/grid-snapshots.ts:63,106`. The tool
  exposes `deltaChecksum` from `delta.delta.checksum` (`src/farmbench/tools/registry/grid.ts:178-184`)
  and live FNV checksums (`liveGridSummary :98-121`), never `record_hash` or `checksumV2`.
- **Why:** a colliding FNV record could forge an in-memory restore; the strong hash is only
  checked on disk read. The agent cannot observe the strong checksum at all, so the persona's
  "checksummed record" guarantee is only partially surfaced. `lat.md/spatial-realism.md#Grid snapshots :43`
  acknowledges the FNV + `checksumV2` scheme, so this is a stated-weakeness finding, not a hidden
  bug.
- **Fix:** have `restoreFieldGrid` optionally verify a supplied SHA-256 `record_hash`; surface
  `record_hash` and `checksumV2` through `gridSnapshotStatus`/`get_grid_status` and
  `buildObservation`.
- **Evidence:** source-verified.

## F6 [Low] Replay evidence is operator-only; default replay is restore-only; strict flag is inert without `--resume`; no 365-day probe

- **Where:** `src/farmbench/cli/commands/replay.ts#runReplay :302-406` (restore + checksum compare,
  `--strict` forwarded only under `options.resume === true` at `:324-332`);
  `#runReplayResume :189-299` (re-simulates via `end_phase`, but when the last snapshot sits at the
  final tick `advancedPhases === 0` and the hash comparison is between persisted hashes);
  `#runReplay :383-389` reports `resumedMatches` without warning when `restoredFields` is empty
  (`:275-280`).
- **Why:** the persona's "final stateHash match" check exists only in operator CLI output and can
  be vacuous; `lat.md/scripts-and-tooling.md:73` records that full 1,460-tick golden replay shards
  were removed as impractically slow. No fixed-seed dispatcher probe was run in this audit, so
  there is no observed 365-day persisted-replay evidence.
- **Fix:** flag empty restores, refuse to label a zero-advance replay "re-simulated", make `--strict`
  apply to default replay or reject it there, and publish a bounded `--seed 1` replay evidence
  artifact pinning the final `stateHash`.
- **Evidence:** source-verified + committed-artifact (CLI/test source read, not executed).

## F7 [Low] Observation and snapshot capture give the agent no control or summary of the seam

- **Where:** `src/farmbench/engine/observe.ts#buildObservation :4013` has no grid-snapshot,
  checksum or `stateHash` field (its `gridUp` at `:3174` is power-grid state);
  `src/farmbench/tools/registry/grid.ts#gridToolEntries :134-256` has no snapshot-taking action;
  capture is a side effect of `src/farmbench/runner/session-commit.ts#commitSessionPhase :77-110`
  and `src/farmbench/runner/phase-advance.ts#advanceSessionPhase :162-174`.
- **Why:** the agent cannot choose a mid-season snapshot moment, and the briefing does not hint
  that `get_grid_status` exists; grounding depends on the agent already knowing the tool. This is
  an enabling-tool/observability gap for the persona's orientation step.
- **Fix:** project a small `gridSnapshot` block into `buildObservation` (snapshot id, checksum,
  enabling tool `get_grid_status`) and add a guarded `snapshot_field_grid` tool that surfaces a
  chosen field's snapshot id and checksums.
- **Evidence:** source-verified.

---

## Verified working (source-verified unless noted)

- `commitSessionPhase` passes a live grid callback to `commitPhase`
  (`session-commit.ts:87-96`); `commitPhaseImpl` → `writeSnapshotImpl` → `persistGridSnapshots`
  writes canonical JSON + SHA-256 `record_hash` grid rows
  (`run-store.ts:1297-1299`; `snapshot-storage.ts:103-105`; `grid-snapshots.ts:40-69`).
- `snapshotFieldGrid` / `restoreFieldGrid` are live, checksum-bearing and bound to phase commits
  (`grid-tick.ts:1967-1981,1988-2033`; `io.ts#restoreGrid :122-191`).
- `readLatestGridSnapshots` verifies the SHA-256 hash on read and orders by field
  (`grid-snapshots.ts:86-114`), with live callers in run-store, grid tool, replay CLI and Elysia.
- `restoreGridSnapshotsForReplay` rebuilds rasters, applies deltas and verifies `checksumV2`
  (`grid-snapshots.ts:228-267`); `createSession` restores the same records into a live session
  (`dispatcher.ts:431-434`).
- `replay --resume --strict` compares resumed vs uninterrupted `stateHash` and gates exit status
  (`replay.ts:261-286`).
- `get_grid_status` is registered, agent-admitted, phase `'*'` and receives `db`/`runId` in
  persisted sessions (`grid.ts:134-256`; `registry.ts:962-964,1054-1088`; `dispatcher.ts:1548-1553`).

## Resolved since prior audit

The prior report in this folder was treated as a historical lead. Re-checking it against current
source:

- **Prior F1 (read newest snapshot only)** — **still present, re-ranked F2.** `latestGridSnapshotId`
  at `grid-snapshots.ts:117-130` is unchanged; the AI-mode caller now correctly passes grid rows
  (`season/attempt.ts:742,802`), narrowing the impact.
- **Prior F2 (no agent replay path)** — **still present, re-ranked F1 (High).** No dispatchable
  restore tool exists; this is now the top finding because it blocks the persona loop.
- **Prior F3 (full rasters + redundant deltas)** — **still present, re-ranked F4.**
- **Prior F4 (FNV vs SHA-256)** — **still present, re-ranked F5.**
- **Prior F5 (replay is restore, not re-simulation)** — **partially resolved / refined into F6.**
  `runReplayResume` *does* re-simulate with `end_phase` and compare `stateHash` (`replay.ts:248-264`);
  the accurate statement is that default `runReplay` is restore-only and the re-simulation can be
  a zero-advance hash comparison when the newest snapshot is already at the final tick.
- **Prior F6 (no SQLite-backed replay test)** — **resolved against current source.**
  `tests/unit/engine/p1-spatial-realism.test.ts:618-637` drives `commitPhase` → `gridSnapshotStatus`
  → `restoreGridSnapshotsForReplay` with checksum equality, and
  `tests/unit/engine/grid-tick-wiring.test.ts:783-836` drives a real session commit →
  `readLatestGridSnapshots` → `createSession` restore → equal `stateHash`/`gridLiveChecksum` over 16
  phases. Both were read as committed artifacts; no test command was run.

No runtime re-probe was performed: no test command and no fixed-seed dispatch probe were executed,
per the operator constraint. All above findings rely on static file/symbol evidence and live-caller
chains.
