# Stage 5 — SQLite commit

## Question

Find the live caller of `persistGridSnapshots`; does a real `endPhase` commit write grid rows, not just a unit test?

## Intended contract (docs)

`lat.md/architecture.md#Run lifecycle` (lines 15–19) says each agent phase ends in `endPhase` and `openRunStore` commits phases. `lat.md/persistence-formats.md#Snapshot storage module` (lines 43–47) says `writeSnapshotImpl` writes a snapshot with its dependent rows; `lat.md/persistence-formats.md#Grid snapshots` (lines 31–35) says `persistGridSnapshots` writes records bound to a snapshot. `lat.md/runner-internals.md#Concurrency and commit helpers` (lines 49–53) says `commitSessionPhase` owns transcript slicing, commit watermarks, and grid snapshots. `lat.md/persistence.md#Run store` (lines 7–11) promises that every phase commit binds state, transcript, and grid truth together.

## What works — verified live caller chain

`invokeTool` → `end_phase` → `advanceInteractivePhase`/`advanceSessionPhase` → `commitSessionPhase` → `store.commitPhase` → `commitPhaseImpl` → `writeSnapshotImpl` → `persistGridSnapshots`. Concretely:

- `src/farmbench/runner/dispatcher.ts#invokeTool:803` handles `end_phase`; `src/farmbench/runner/phase-advance.ts:147` calls `commitSessionPhase` after advancing the phase (second call at line 185 for reflection resolution).
- `src/farmbench/runner/session-commit.ts#commitSessionPhase:61` passes `() => snapshotSessionGrid(session)` as the 8th argument to `store.commitPhase` (line 79); `#snapshotSessionGrid:21` walks every entry in `session.gridWorld.store`.
- `src/farmbench/persistence/run-store.ts#commitPhase:488` forwards to `#commitPhaseImpl:1128`, which calls `writeSnapshotImpl(db, runId, state, gridSnapshots?.())` at line 1148 when a snapshot is due.
- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:64` calls `persistGridSnapshots(db, runId, snapshotId, gridSnapshots)` at line 96; `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:9` inserts one row per field with `canonicalStringify(record)` and its SHA-256 digest.

**Observed result (`.probe-s08-commit.ts`, `--seed 1`, realism_v1, cellM 10):** 8 real `end_phase` invocations (6 accepted, 2 reflection-gated then resolved) produced 8 state snapshots and **7 `grid_snapshot` rows** at snapshot ids 2–8 — tick 0 had no allocated grid world, every later commit did. Each row carried `field_id: 'F-001'`, `seed: '1'`, and ~181–182 KB of canonical JSON. This is a genuine SQLite write from a real session commit, not a unit-test scaffold.

The only production session that builds persistence is a provider-season attempt: `src/farmbench/season/attempt.ts:407` opens the managed run and line 421 calls `createSession` with `{runId, store}`; `src/farmbench/cli/commands/run.ts` does neither (Stage 8).

## What is broken or missing for an AI agent

- Grid rows are only written when a session has persistence **and** a grid world, so the persona's public `farmbench run --ruleset realism_v1` path produces zero persisted records (Stage 8 / finding F3).
- Snapshot cadence depends on `snapshotMode` and retention: `commitPhaseImpl` (line 1146) takes a snapshot only for `phase` mode, tick 0, or `night`; `pruneSnapshots` (`snapshot-storage.ts:32`) deletes grid rows below the retention cutoff. A mid-season row can disappear before the agent reads it.
- No tool reports the commit's `snapshotId` or the number of grid rows written; the agent gets no confirmation that its grid truth was durably bound.

## Fix

1. Return `{snapshotId, gridRowsWritten, gridChecksumsByField}` from `commitSessionPhase` and surface it in the `end_phase` tool result / observation.
2. Add a `snapshotFieldGrid`-on-demand tool (Stage 2) so a grid row can be forced before a planned stop, independent of cadence.
3. Expose `readLatestGridSnapshots` through a public tool so the write can be observed (Stage 6).

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeTool:803`; `src/farmbench/runner/phase-advance.ts:147,185`; `src/farmbench/runner/session-commit.ts#commitSessionPhase:61`, `#snapshotSessionGrid:21`; `src/farmbench/persistence/run-store.ts#commitPhase:488`, `#commitPhaseImpl:1128-1150`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:64,96`, `#pruneSnapshots:32`; `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:9`; `src/farmbench/season/attempt.ts:407,421`; `--seed 1` probe `.probe-s08-commit.ts` fields `gridRowCount: 7`, `gridRowSnapshotIds`, `stateSnapshotCount.n: 8`.
