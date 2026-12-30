# 05 — Row parsing

## Stage question

Does replay read exactly the rows in the committed range, and does
`parseSnapshotRow` enforce what it claims?

## Source trace

- `parseSnapshotRow(row)` — `src/farmbench/persistence/snapshot-storage.ts:356`.
  Decodes `state_json`, runs `parsePersistedState`, recomputes
  `sha256HexUtf8(canonicalStringify(state))`, rejects a null or mismatched
  `state_hash` with `PersistedDataError` (`STATE_HASH_MISMATCH`), then runs
  `assertStateInvariants` (wrapping failures as `INVALID_PERSISTED_DATA`).
- Live callers: `readSnapshotImpl` (`snapshot-storage.ts:410`),
  `RunStore.readSnapshotStates` (`run-store.ts:679`),
  `RunStore.readLatestSnapshot` (`run-store.ts:1025`).
- `readSnapshotStates` (`run-store.ts:662`) selects `state_json, state_hash
  FROM state_snapshot WHERE run_id = ? ORDER BY id LIMIT ? OFFSET ?` and parses
  each row. **It never reads `run_meta.posting_watermark` or `event_watermark`.**
- Dedupe is enforced on write, not on read: `writeSnapshotImpl` reuses an
  existing `(run_id, tick, state_hash)` row (`snapshot-storage.ts:80-85`) and
  `appendDayLogImpl` reuses an identical day-log payload (`run-store.ts:1458-1468`).

So the invariant "replay reads exactly the committed rows" is enforced by
content hashes + write-side dedupe, **not** by the append cursor. The cursor is
an append optimization only.

## Runtime probe (`--seed 1`)

- `replayProbe.snapshotCount = 17`
- `replayProbe.duplicateTicks = 0`
- Per-frame cumulative ledger ids: 380 across 17 frames, 40 unique — expected,
  because every snapshot carries the full ledger. Streaming via `diffFrames`
  produced `diffAddedPostingIds = 39` (opening snapshot has 1 posting) with
  `diffRepeatedAddedIds = 0`.
- `openReplayCursor` paging returned indices `[0..4]` and `[5..9]` with no overlap.
- Every row parsed successfully (`parseSnapshotRow` did not throw).

## What works

- Hash verification on read is real and fails closed on tampered state.
- Replay via `readSnapshotStates` / `openReplayCursor` is exact and
  duplicate-free for a phase-mode run.
- `writeSnapshotImpl` is idempotent for retried `(run_id, tick, state_hash)`.

## What is broken or missing for an AI agent

- **F4 (Medium):** the docs imply cursor-bounded replay, but replay is bounded
  by `ORDER BY id` over all snapshots. An agent reading the docs would look for a
  cursor that replay never consults. Fix the docs
  (`lat.md/provenance-integrity.md#Snapshot integrity`,
  `lat.md/persistence-formats.md#Snapshot storage module`) to attribute replay
  exactness to state/row hashes, and say plainly that the cursor is an append
  optimization.
- **F6 (Low):** replay is not exposed as an agent tool (see
  [07-replay-probe.md](07-replay-probe.md)).

## Fix

- Documentation correction (no code change required for the hash-based
  guarantee).
- If a cursor-bounded read is wanted (for paged/incremental replay), add an
  optional `afterPostingId`/watermark bound to `readSnapshotStates` and test it;
  do not describe it today as if it exists.

