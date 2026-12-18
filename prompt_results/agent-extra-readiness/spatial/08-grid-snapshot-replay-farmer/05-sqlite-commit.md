# Stage 5 — SQLite commit

**Question:** find the live caller of `persistGridSnapshots`; does a real `endPhase` commit write
grid rows, not just a unit test?

**Contract from docs.** `lat.md/persistence-formats.md#Snapshot storage module` (`:69-75`):
`writeSnapshotImpl` canonicalizes once for JSON and SHA-256, dedups `(run_id, tick, state_hash)`,
and `pruneSnapshots` deletes dependent grid rows. `lat.md/persistence-formats.md#Grid snapshots`
(`:49-57`): records use `grid-chunk-delta-v1`, canonical JSON with SHA-256 `record_hash`, keyed to
the newest `state_snapshot` id. `lat.md/architecture.md#Run lifecycle` (`:17-23`): `endPhase`
runs `runTick` and persistence commits phases. `lat.md/persistence.md#Run store` (`:11-17`):
`commitPhase` writes day-log, snapshot, transcript and grid rows in one transaction.

## What works (source-verified)

**Live caller chain (the answer is yes):**

1. `src/farmbench/runner/dispatcher.ts#invokeToolCore` routes `end_phase` / `end_day` through
   `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (`:109-175`), which calls
   `src/farmbench/runner/session-commit.ts#commitSessionPhase` (`:162-174`).
2. `session-commit.ts#commitSessionPhase` (`:77-110`) calls
   `session.persistence.store.commitPhase(runId, day, phase, tick, payload, state, slice,
   () => snapshotSessionGrid(session))` (`:87-96`). The grid snapshots are a lazy callback, not a
   unit-test fixture.
3. `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (`:1275-1307`) opens
   `db.transaction(...)` and, when `takeSnapshot` is true, calls
   `writeSnapshotImpl(db, runId, state, gridSnapshots?.())` (`:1292-1299`). With default
   `snapshotMode = 'phase'` (`run-store.ts:308`) every phase takes a snapshot; `nightly` mode still
   takes tick 0, night and the year boundary.
4. `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (`:62-107`) inserts the
   `state_snapshot` row and then calls `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)`
   at `:103-105` when records exist.
5. `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` (`:40-69`) prepares
   `INSERT INTO grid_snapshot (snapshot_id, run_id, field_id, seed, record_json, record_hash) ...`
   (`:46-48`) and writes `canonicalStringify(persisted)` plus `sha256HexUtf8(json)` per field
   (`:56-64`). The `grid_snapshot` table is migration v9
   (`lat.md/persistence-formats.md#Migrations module :65`).
6. The AI-mode settlement path also commits grid rows explicitly:
   `src/farmbench/season/attempt.ts:739-743,799-803` passes `snapshotSessionGrid(session)` to
   `writeSnapshot` on both success and failure stop points.

So a real 365-day `end_phase` commit writes hashed grid rows; this is not a test-only path. The
commit is atomic with the state snapshot/transcript/day log in one transaction
(`run-store.ts:1288-1306`).

## What is broken or missing for the agent

1. **Grid rows are conditional on a callback that some writers omit.**
   - `src/_elysia/app/src/sessions/manager.ts#finalize` (`:1144-1162`) calls
     `opened.store.writeSnapshot(runId, toolSession.run.state)` with **no** grid callback. Any
     game-mode session whose final state hash differs from its last committed phase snapshot
     creates a newest snapshot with zero grid rows.
   - `src/farmbench/cli/commands/run.ts#persistScoredRun` (`:138-151`) writes the opening snapshot
     and a final `commitPhase` with no grid callback; the newest snapshot has no grid rows.
   - `src/farmbench/validity/performance.ts:628` similarly commits without a grid callback.
   Combined with stage 6's newest-snapshot binding, replay from those stores restores nothing.
2. **Dedup suppresses grid writes on identical state hash.**
   `snapshot-storage.ts#writeSnapshotImpl :77-82` returns the prior snapshot id before the grid
   insert at `:103-105`. Because raster bytes live in `GridWorld` (outside `FarmState`), a raster
   change need not change `state_hash`; see stage 2.
3. **No "commit snapshot" agent tool.** The agent cannot ask the runner to commit a grid snapshot
   at a chosen tick; it only gets the implicit per-phase commit. This limits the persona's
   mid-season snapshot control.
4. Runtime under `--seed 1` was **not re-probed** (operator constraint); the chain is static
   source evidence.

## Fix

- Make grid persistence unconditional for runs that carry a grid world: have `writeSnapshotImpl`
  accept a `GridWorld` (or always require the callback) and persist before dedup, so no snapshot
  row can be gridless while a live world exists.
- Update `manager.ts#finalize`, `persistScoredRun` and the performance harness call sites to pass
  `snapshotSessionGrid(session)` (or an equivalent) where a grid world is present.
- Expose a commit control tool if mid-season snapshot timing is part of the intended agent loop.

## Evidence

source-verified (full caller chain); runtime-probed: none.
