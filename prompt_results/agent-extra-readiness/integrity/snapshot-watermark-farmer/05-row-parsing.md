# Stage 5 — Row parsing

## Question

Does `parseSnapshotRow` bound replay to exactly the committed range, with no skips or duplicates?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module` says "`parseSnapshotRow` verifies stored hashes on read," while `persistLedgerAndEvents` "appends only records newer than the per-run watermark." `lat.md/provenance-integrity.md#Snapshot integrity` says a hash mismatch raises `PersistedDataError` instead of returning suspect state. `lat.md/cli-and-operations.md#Replay and reporting` says replay "steps persisted runs; reports and leaderboards summarize sealed manifests." The prompt's stage 5 frames `parseSnapshotRow` as the cursor-bounded replay reader — this audit checks that framing against the code.

## What works

- `parseSnapshotRow(row)` re-canonicalizes `state_json` and compares SHA-256 against `state_hash`; a mismatch throws `PersistedDataError` with code `STATE_HASH_MISMATCH` (`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`). The `--seed 1` probe supplied `state_hash:'deadbeef'` and observed exactly that error.
- It is genuinely the read choke point for snapshots: `readSnapshotImpl:269-285` (newest/oldest), `readSnapshotStates:573-598` (replay), `readOpeningStateImpl:867-879` (immutable opening), and `backfillOpeningStates:886-918` all route through it (some via `parsePersistedState`). Tampered state cannot enter replay silently.
- Row removal is protected: a `--seed 1` probe tried `DELETE FROM state_snapshot` on a middle row and SQLite rejected it with `FOREIGN KEY constraint failed` because `tasks`, `memory_snapshot`, and `grid_snapshot` reference it (`migrations.ts:47-62,175-185`).

## What is broken or missing for an AI agent

- **`parseSnapshotRow` is not a cursor-bounded reader at all.** It takes a single `{state_json, state_hash}` row and returns one state; it has no `runId`, no watermark, and no range argument. Replay bounds reads by snapshot row id: `readSnapshotStates:576-585` issues `SELECT … FROM state_snapshot WHERE run_id = ? ORDER BY id LIMIT ? OFFSET ?`, and `openReplayCursor:71-90` indexes frames by `offset + index`. The per-run append watermark (`posting_watermark`/`event_watermark`) never participates in a replay read. The prompt's assumed stage-5 contract does not exist in the code; `lat.md/persistence-formats.md#Snapshot storage module` is accurate, but there is no doc stating that the cursor is *not* the replay bound.
- **Completeness is incidental, not asserted.** Hash checking proves a row was not edited, not that the frame set is complete. If a snapshot row were removed (e.g. by an operator with FK checks off) replay would silently return fewer frames with no error; nothing compares frame count/tick span to a committed monotonic watermark.
- **The two natural replay view helpers are dead.** `src/farmbench/runner/replay-cursor.ts#frameLedgerView:138-148` and `#frameEventsView:150-161` have zero callers in `src/`, `scripts/`, or `tests/` (grep). The live replay CLI (`src/farmbench/cli/commands/replay.ts#runReplay:28-31`) calls `diffFrames`, which re-derives postings/events from `frame.state` instead. Published helpers with no live caller are a defect under this audit's rules.

## Fix

1. Amend `lat.md/persistence-formats.md#Snapshot storage module` / `lat.md/cli-and-operations.md#Replay and reporting` to state plainly that replay is bounded by snapshot row id (offset/limit), not by `readWatermarks`, and that `parseSnapshotRow` is a per-row hash verifier only.
2. Add a replay completeness check: persist a monotonic commit count in `run_meta` and have `openReplayCursor` verify that frame count and tick span match it (or at minimum that ticks are strictly increasing modulo the legitimate reflection commit), throwing on a gap.
3. Wire `frameLedgerView` / `frameEventsView` into `src/farmbench/cli/commands/replay.ts#runReplay` so the published helpers have a live caller, or delete them and update `lat.md/runner-internals.md#Replay timelines and perturbation`.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`, `#readSnapshotImpl:269-285`; `src/farmbench/persistence/run-store.ts#readSnapshotStates:573-598`, `#readOpeningStateImpl:867-879`; `src/farmbench/runner/replay-cursor.ts#openReplayCursor:64-91`, `#frameLedgerView:138-148`, `#frameEventsView:150-161`; `src/farmbench/cli/commands/replay.ts#runReplay:28-31`; `src/farmbench/persistence/migrations.ts:23-62,175-185`. `--seed 1` probes: `probe-core.out.json` (`parseSnapshotRowTamper`, `replay.frameCount`), `probe-complete.out.json` (`FOREIGN KEY constraint failed`). `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/cli-and-operations.md#Replay and reporting`.
