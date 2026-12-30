# 07 — Replay probe

## Stage question

Does a full replay produce each row exactly once, with no skips or duplicates?

## Source trace

| Symbol | Location | Role |
|---|---|---|
| `openReplayCursor` | `src/farmbench/runner/replay-cursor.ts:76` | builds `ReplayFrame[]` from `store.readSnapshotStates(runId, {offset, limit})` |
| `seekCursor` / `stepCursor` | `replay-cursor.ts:127,115` | frame navigation |
| `diffFrames` | `replay-cursor.ts:176` | added/removed posting/event/notice ids, lots, work orders |
| `buildFullReplayTimeline` | `replay-cursor.ts:320` | merges day logs, recorded events and transcript |
| `readSnapshotStates` | `src/farmbench/persistence/run-store.ts:662` | parses every snapshot via `parseSnapshotRow` |

### Live-caller chain

- CLI: `src/farmbench/cli/commands/replay.ts:79,145` (`replay`, `replay --frames`,
  `replay --diff`, `replay --resume`, `replay --probe`) and
  `src/farmbench/cli/commands/timeline.ts:83`.
- Dashboard: `src/_elysia/app/src/routes/runs.ts:602` (`/api/runs/:runRef/replay`)
  and `:683` (`/replay/state`).
- **Agent tool surface: none.** `Object.keys(TOOL_REGISTRY)` contains no tool
  matching `replay|snapshot|checkpoint` (probe:
  `toolNamesMatchingCursorSurface = []`). A provider-driven agent cannot replay
  or diff its own committed frames.

## Runtime probe (`--seed 1`)

- 17 committed snapshots replayed from the store.
- 0 duplicate ticks.
- `diffFrames` over consecutive frames reported 39 newly added posting ids, 0
  repeated adds, 0 removed.
- Cumulative posting ids over raw frames = 380 (full ledger in each frame), 40
  unique — i.e. the frame payload is cumulative, so a naive consumer must diff
  frames, not concatenate them.
- Paged cursor (`offset 0 limit 5` then `offset 5 limit 5`) returned absolute
  indices `[0..4]` and `[5..9]` with no overlap.
- `seekCursor(stepCursor(cursor, 1), 1).position = 1`.

## What works

- Full replay is lossless and duplicate-free for phase-mode runs.
- Paging, seeking and frame diffs behave correctly.
- Every replay frame is hash-verified on read.

## What is broken or missing for an AI agent

- **F4 (Medium):** replay is not part of the public tool surface. The persona in
  the prompt ("reads back the append stream through replay") can only do this
  after the run via the CLI or dashboard, not during the 365-day loop.
- **F4 (Medium):** replay ignores the append cursor entirely (see
  [05-row-parsing.md](05-row-parsing.md)); the docs imply a cursor-bounded
  guarantee that the code does not implement.

## Fix

- Add a bounded read-only replay tool for agents (e.g. `get_replay_frame` by
  tick/index, or `diff_replay_frames`), wired to `openReplayCursor`/`diffFrames`.
  Because snapshots are read-only this does not mutate state and can be gated to
  `*` phases.
- If that is out of scope, scrub the doc wording so the cursor is not described
  as the replay bound.

