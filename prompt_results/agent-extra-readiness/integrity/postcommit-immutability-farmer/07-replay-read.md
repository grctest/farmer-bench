# Stage 7 — Replay read

**Lens question:** does reloading committed state reproduce the original rows exactly? Trace the
replay cursor, frame views, diffs and the `replay --resume` verification path.

**Evidence label:** source-verified. No CLI probe was run; the operator brief restricts this run to
static evidence.

## Contract

- [[lat.md/cli-commands.md#Replay, timeline, and diff]]: replay walks snapshots; `--frames` is a
  read-only branch; `--resume --until-day` is parsed inline; `--strict` is only effective for
  resumed replay, and "a resumed replay whose state hash differs from the uninterrupted run exits
  1".
- [[lat.md/persistence.md#Run store]]: snapshot readers re-validate on read; a corrupt row fails
  identically during replay and verification.
- [[lat.md/spatial-realism.md#Grid snapshots]]: grid records are bound to the newest state
  snapshot so replay restores exact truth.

## Implementation trace

1. `src/farmbench/persistence/run-store.ts#readSnapshotStates` (lines 607–632) pages
   `state_snapshot` ordered by `id`, parses each row through `parseSnapshotRow`, and returns
   `{ tick: row.tick, clock: parsed.state.clock, stateHash: parsed.stateHash, state: parsed.state }`.
2. `src/farmbench/runner/replay-cursor.ts#openReplayCursor` (lines 76–103) maps those into
   `ReplayFrame`s; `seekCursor` (127–147) binary-searches by frame tick.
3. `replay --frames` (`src/farmbench/cli/commands/replay.ts:47–118`) emits per-frame ledger and
   event ids from the snapshot state (`frameLedgerView`/`frameEventsView`,
   `replay-cursor.ts:149–173`).
4. `replay --diff` (`replay.ts:122–186`) diffs two frames by id sets
   (`replay-cursor.ts#diffFrames`, `diffAllIds`).
5. `replay --resume` (`replay.ts:189–299`) is the only path that re-executes the engine: it reads
   the newest snapshot plus grid records, creates a session, advances phases to `targetTick`, and
   compares the resulting hash with the recorded one.

## What works

- Every frame read through `readSnapshotStates` is hash-verified and invariant-checked, so a
  stale-hash snapshot stops replay instead of being rendered.
- Frame ordering is by immutable row id, and `seekCursor` is monotone over the tick order.
- Diffs are id-set based, so added/removed postings and events are reported explicitly rather than
  inferred from indices.
- `replay --resume` is opened with `withSingleRun(..., { readonly: true })`
  (`replay.ts:204–207`), so replay never commits rows itself.
- Grid restore re-verifies `checksumV2` after overlaying deltas
  (`grid-snapshots.ts:163–202`), so a corrupted raster fails rather than replaying wrong.
- Ordinary `replay` compares the restored grid checksum with the persisted one and reports
  `resumedMatches` (`replay.ts:369–389`).

## What is broken or missing

1. **`replay --resume --until-day` can never report equality.** Two independent defects in
   `runReplayResume`:
   - It always resumes from the **newest** snapshot (`resumeAt = snapshots.at(-1)`, line 216) even
     when `--until-day` names an older one; the advance loop then does nothing because
     `session.run.state.clock.ticks` is already past `targetTick` (lines 246–254).
   - The comparison mixes hash families: `resumedStateHash = stateHash(session.run.state)` is
     the domain-prefixed `canonicalHash` (`facade.ts:443–445` → `canonical.ts:54–57`), while
     `target.stateHash` is the plain SHA-256 stored in `state_snapshot.state_hash`
     (`snapshot-storage.ts:72–73`). They can never be equal when a target exists
     (`replay.ts:261–264`).

   Net effect: with `--until-day`, `equal` is always false and `--strict` always exits 1, even for
   a perfect replay. Without `--until-day` (target undefined) the comparison is same-family and
   works. (Finding F2.)
2. **Grid restore is bound to the newest snapshot, not the target.** `readLatestGridSnapshots`
   (`grid-snapshots.ts:86–114`, `117–130`) returns records for the newest `state_snapshot` only.
   A grid-less terminal snapshot hides earlier grid truth (see F7 in stage 8), and a `--until-day`
   target earlier than the newest snapshot would restore rasters from a later frame.
3. **Frame tick comes from an unverified column** (F4): `readSnapshotStates` returns `row.tick`
   while the verified state says `state.clock.ticks`. A tampered column misdirects `seekCursor`
   and the frame labels without failing any hash.
4. **Normalized ledger/event rows are not part of replay.** `--frames` renders postings/events from
   the snapshot state, while the dashboard's replay state view mixes in rows from the ledger table
   (`runs.ts:593–599`). The two views can disagree without an error (F3).

## Fix

- In `runReplayResume`, pick the **target** snapshot as `resumeAt` (and its grid records), then
  advance only if `targetTick > resumeAt.tick`; otherwise restore the target directly.
- Compare like with like: either use `sha256HexUtf8(canonicalStringify(state))` for the resumed
  state, or store `canonicalHash(state)` in `state_snapshot` (a schema change) and keep
  `stateHash()` as the one public identity. Add a unit test that a no-op `--until-day` replay
  reports `equal: true` and `--strict` exits 0.
- Derive `tick` from the parsed state and assert equality with the column.
- Read grid records for the chosen snapshot id rather than "newest", and fail loudly when the
  chosen snapshot has no grid rows but an earlier one does.
