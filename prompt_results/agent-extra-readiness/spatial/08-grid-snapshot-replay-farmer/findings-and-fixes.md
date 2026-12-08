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

Re-verified: grid-snapshots.ts:40-69 still writes `{...record, kind, deltas}` with the full base layers, and `encodeAllLayerDeltas` (:72-83) still encodes every layer; the "base rasters retained only for clean chunks" comment is still at grid-tick.ts:1536-1540 and lat.md/persistence-formats.md:55 still omits the retained base (source-verified). Medium kept: no correctness loss today, but the stored representation is larger and contradicts the documented wire format.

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

Re-verified: dispatcher.ts:399-402 still only loops `restoreFieldGrid(record, seed, gridWorld)`, and `restoreGridSnapshotsForReplay` (grid-snapshots.ts:228-267) is still called only at replay.ts:344 in the non-resume report (source-verified).

Improved fix: also make the equality enforced, not just reported. In the resume path `restoredChecksum` and `resumedChecksum` are printed (replay.ts:233, :265) but never compared, and in the non-resume path `resumedMatches` (:371-377) is computed but the command still returns 0 on mismatch. Have the shared restore helper return the verified per-field checksums, assert them against the persisted record (and against the live world) in both paths, and make `--strict` (or always) exit non-zero on a grid checksum mismatch. Note that `stateHash` cannot substitute: it hashes `FarmState` only (facade.ts:447-449), while rasters live in `session.gridWorld` (dispatcher.ts:263-264), so a bad grid restore is invisible to the hash unless it propagates through a later Night close. Regression scenarios to add: positive - a deliberately blanked dirty chunk in the base is repaired by the delta and the asserted checksum matches; negative - a corrupted delta makes `replay --resume` exit non-zero rather than printing a mismatch and returning 0.

## GS-03 (Low) — `encodeFieldDelta` has no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (`:1518`).
- Why: `rg encodeFieldDelta src` returns only the definition; persistence uses
  `encodeRecordFieldDelta` (`grid-snapshots.ts:78`).
- Fix: delete it or route the persistence encoder through it when a live world is available.
- Regression scenario:
  - Positive: the two encoders produce identical `GridChunkDelta` for the same dirty chunks.
  - Negative: a stale dirty set changes the payload.

Re-verified: `rg encodeFieldDelta src` still returns only the definition at grid-tick.ts:1518; persistence still calls `encodeRecordFieldDelta` (grid-snapshots.ts:78) (source-verified).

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

Re-verified: grid.ts:134-257 still registers exactly one tool, `get_grid_status`; replay is CLI-only (replay.ts:290-320) (source-verified).

## New findings (enhancement pass)

### NEW-01 (Medium) - `replay --resume` never advances: the target is always the newest snapshot

- Evidence class: source-verified (source arithmetic; runtime not re-probed).
- File/symbol: `src/farmbench/cli/commands/replay.ts#runReplayResume` (`:214-252`);
  `src/farmbench/persistence/run-store.ts#readRun` (`:362-395`),
  `#readSnapshotStates` (`:591-617`).
- Why: `readRun` returns the newest `state_snapshot` state (`readLatestSnapshotImpl`), and
  `snapshots` is every persisted snapshot in commit order, so `resumeAt = snapshots.at(-1)` is
  the same snapshot. Without `--until-day`, `targetTick` is `run.state.clock.ticks`, equal to
  the restored tick, so the `while (session.run.state.clock.ticks < targetTick)` loop runs zero
  phases and `equal` compares the restored state hash with the hash of the state it was
  restored from - vacuous unless restore itself corrupts state. With `--until-day`,
  `[...snapshots].reverse().find(entry => entry.clock.day <= untilDay)` can only return an
  earlier-or-equal snapshot, so `targetTick <= current` again and the loop still runs zero
  phases; if the target is earlier, `equal` is false by construction even though nothing is
  wrong. `advancedPhases` in the report is therefore always 0. The `end_phase` replay loop is
  unreachable in practice.
- Fix: pick the target before restoring - e.g. resume from snapshot N (an explicit
  `--from-tick`) and replay forward to snapshot N+1 or `--until-day`, re-executing the
  recorded decisions rather than bare `end_phase`; or, if the intent is only restore
  verification, remove the advance loop and rename the mode to `--verify-restore`, comparing
  `gridLiveChecksum`/stateHash against the restored snapshot directly and failing on mismatch.
- Regression scenario:
  - Positive: resume from snapshot N and advance to snapshot N+1; the replayed state hash
    equals the stored N+1 hash and `advancedPhases > 0`.
  - Negative: tampering one persisted grid chunk makes the restore verification fail loudly
    instead of reporting `equal: true` at zero advanced phases.

## Enhancement pass summary

- GS-01: Confirmed (Medium kept; source-verified). Fix valid as written.
- GS-02: Confirmed (Low kept; source-verified). Fix improved (assert checksums, fail closed,
  note stateHash does not cover gridWorld).
- GS-03: Confirmed (Low kept; source-verified). Fix valid as written.
- GS-04: Confirmed (Low kept; source-verified). Fix valid as written.
- Corrected: 0 findings; 2 material claims corrected (resume "advances to the target tick";
  state-hash comparison catching grid restore) in README/stage 7.
- Invalidated: 0. Superseded: 0. Needs-runtime: 0 (NEW-01 is proven by source arithmetic, not
  by a runtime success claim).
- New: NEW-01 (Medium).
- Runtime: not re-probed (no dispatcher probe authorized; fixed setup seed 42, current
  ruleset, "standard diversified farm", 365 days).
