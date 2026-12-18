# Stage 7 — Replay probe

Question: does a full replay produce each row exactly once, with no skips or duplicates?

## Two replay products

1. **Snapshot replay** (`replay-cursor.ts#openReplayCursor`, `#seekCursor`, `#stepCursor`; CLI `replay --frames`, `replay --resume`, `replay diff`): reads `state_snapshot` rows in id order, verifies each with `parseSnapshotRow`. One row → one frame; nothing is skipped or duplicated by construction (see stage 5).
2. **Timeline replay** (`runner/timeline.ts#buildRunTimeline`, `runner/replay-cursor.ts#buildFullReplayTimeline`; CLI `timeline`): merges day logs, event evidence (with rowid `seq`) and transcript entries, sorted by tick → seq → id.

## What holds

- Snapshot frames are complete and ordered; paging keeps absolute indices.
- Event evidence carries commit order (`EventEvidenceWithSeq`) and is hash-verified row by row.
- The timeline never re-invokes the engine or model, and the seed is never exposed.
- Frame diffs (cash/NAV/lot/work-order/posting/event/notice ids) are derived from two verified frames.

## F-06 (Medium) — `replay --resume --until-day` cannot reach a past target

`cli/commands/replay.ts#runReplayResume` always restores the **newest** snapshot (`snapshots.at(-1)`), then seeks a `target` = last snapshot whose day ≤ `--until-day`, and advances only while `session.ticks < target.tick`. If `untilDay` is earlier than the newest snapshot, `target.tick` is already behind the restored state, the loop does zero work, and `resumedStateHash` (newest) is compared with `uninterruptedStateHash` (target) → `equal: false`; with `--strict` the command exits 1. The option is therefore only meaningful for the latest day, which makes the "strict replay" verification vacuous or always-failing. Fix: build the session from the target snapshot (or from the last snapshot at/before `untilDay`) and compare against that same snapshot, or document `--until-day` as forward-only and reject past days with exit 2.

## F-14 (Low) — the grid cursor is bound to the newest snapshot, not the newest snapshot with grid rows

`persistence/grid-snapshots.ts#latestGridSnapshotId` is `SELECT id FROM state_snapshot ... ORDER BY id DESC LIMIT 1`, and `readLatestGridSnapshots` reads only that id's rows. `get_grid_status`, `replay`, and the human-session restore all use it. If the newest snapshot has no grid rows, grid truth reads as empty rather than stale-but-usable:

- `_elysia/app/src/sessions/manager.ts#HumanSession.finalize` writes a terminal snapshot **without** grid records (`writeSnapshot(identity.runId, toolSession.run.state)` at line 1162), unlike `season/attempt.ts`, which passes `snapshotSessionGrid(session)` at the terminal and failure writes. After a mid-phase stop the terminal state differs from the last phase commit, so the terminal snapshot becomes the newest row and the grid view/restore for that run is empty.
- The opening tick-0 snapshot likewise has no grid rows, so before the first phase commit `get_grid_status` reports a `snapshotId` with zero layers.
- The AI attempt path is safe because both terminal writes include grid records.

Fix: resolve the newest snapshot **having** grid rows for the run (`SELECT MAX(snapshot_id) FROM grid_snapshot WHERE run_id = ?`), or always pass grid records on terminal writes.

## F-15 (Low) — `seekCursor` assumes one frame per tick

`replay-cursor.ts#seekCursor` binary-searches the last frame with `tick <= target` and assumes frames are totally ordered by tick. Frames are ordered by row id, and two commits can share a tick (a Night phase commit and a reflection commit both at the morning tick of the next day; see `persistReflectionResolution`). For a target equal to that tick, the search returns the later-inserted reflection frame rather than the night frame. Cash and NAV are identical in the usual case, but a diff anchored "at tick T" can select a different state than an operator expects. Fix: define a tie-break (e.g., last frame at tick T by id) and document it, or key frames by `(tick, id)`.

## Duplicate-id risk in the timeline

`timeline.ts#buildRunTimeline` derives a day-log entry id from `yearIndex:day:phase:tick` only, not from the payload or row id. Two day logs for the same phase (possible after a crash-resume re-run, [F-05](../findings-and-fixes.md#f-05-medium)) render as two entries with the same id. Similarly `transcriptToTimeline` keys by `yearIndex:day:phase:round:tick`, so two calls recorded in the same round collapse to one id. Neither drops a row, but the ids are not unique keys.

## Assessment

Snapshot replay under the lens is lossless and duplicate-free. The cursor bugs are in the operator-facing seek/resume layer (F-06) and the grid binding (F-14), plus an ordering ambiguity (F-15). None corrupts scored evidence; F-06 makes a verification flag untrustworthy.

Evidence: source-verified (`runner/replay-cursor.ts`, `runner/timeline.ts`, `persistence/grid-snapshots.ts`, `cli/commands/replay.ts`, `_elysia/app/src/sessions/manager.ts`, `season/attempt.ts`).
