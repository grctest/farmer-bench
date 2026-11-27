# Stage 7 — Replay probe

## Question

Does a full replay produce each row exactly once, with no skips or duplicates?

## Intended contract (docs)

`lat.md/runner-internals.md#Replay timelines and perturbation` says `buildFullReplayTimeline` and `seekCursor` "assemble and seek a frame timeline." `lat.md/cli-and-operations.md#Replay and reporting` says `openReplayCursor` / `stepCursor` "walk snapshots" and `diffFrames` shows changes. `lat.md/simulation.md#Phase clock` says night is non-interactive and every simulated phase commits a snapshot and transcript. The audit lens requires replay to be lossless and duplicate-free.

## What works

- Replay is reachable end-to-end. `src/farmbench/cli/commands/replay.ts#runReplay:28-31` calls `openReplayCursor` → `seekCursor` → `cursorFrame` → `diffFrames` → `formatFrameDiff`; the `--seed 1` persisted store returned 1825 frames for the year.
- Snapshot reads are ordered and hash-verified (`readSnapshotStates:576-597` → `parseSnapshotRow`), and `stepCursor:103-112` clamps safely to `[0, frames.length-1]`. Posting ids remained unique over the full year (`postingIdsUnique: true`), and the last frame's posting count (393) matched the final watermark/state (393).
- `seekCursor:115-135` correctly binary-searches a tick-ordered timeline when ticks are unique.

## What is broken or missing for an AI agent

- **364 exact duplicate frames in a 365-day year.** `probe-year`: snapshots 1825, **distinct state hashes 1461**, duplicate rows 364. `probe-detail` confirms groups of two consecutive rows with the *same* `state_hash`, the *same* tick, and the *same* phase — e.g. ids 270/271, tick 216, day 55, morning, identical hash. Root cause: `src/farmbench/runner/phase-advance.ts#persistReflectionResolution:185-206` commits `phase:'reflection'` at `session.run.state.clock.ticks` with the unchanged morning state; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:75-93` has no dedup on `(run_id, tick, state_hash)`. Replay therefore returns each of ~364 states twice — directly violating "each row exactly once."
- **Tick-addressed replay collapses the duplicate pair.** `probe-year`: 364 duplicate tick values (4, 8, 12, …); `probe-core`: tick 4 had frames at indices 4 and 5 (both phase morning), and `seekCursor(cursor, 4)` returned `position: 5`. `farmbench replay --from 4` can never display index 4. `seekCursor` assumes one frame per tick; the reflection commits break that assumption.
- **The timeline merges differently and can still collide.** `buildFullReplayTimeline:225-242` re-sorts day logs/events/transcript by tick then `seq`; `buildRunTimeline:69` constructs day-log ids from `yearIndex:day:phase:tick`, so the duplicate day logs from a retried commit (stage 3) produce identical ids (`day-log:0:1:morning:1`). Events carry no `seq`, so at equal ticks they sort after all sequenced entries regardless of their original phase order.
- **No completeness assertion.** Deleting a row was blocked by FK constraints in the probe, but nothing in replay verifies that the frame set covers the committed tick span; a gap would be returned silently (stage 5).

## Fix

1. Make snapshot insertion idempotent: skip a `state_snapshot` insert when a row with the same `(run_id, tick, state_hash)` already exists, or give reflection commits a distinct tick/sequence. This removes the 364 duplicate frames at the source.
2. Disambiguate `ReplayFrame` by adding a `seq`/`commitId` and change `seekCursor` (and the `--from`/`--to` CLI flags) to address frames by that key, with tick as a convenience selector that returns the *first* matching frame and an explicit index override.
3. Add a `--seed 1` regression asserting 1461 frames with unique ticks for a no-op year, and that `buildFullReplayTimeline` ids are unique.

## Evidence citations

`src/farmbench/runner/replay-cursor.ts#openReplayCursor:64-91`, `#seekCursor:115-135`, `#stepCursor:103-112`, `#buildFullReplayTimeline:225-242`; `src/farmbench/runner/timeline.ts#buildRunTimeline:46-98`, `#transcriptToTimeline:140-156`; `src/farmbench/cli/commands/replay.ts#runReplay:28-31`; `src/farmbench/runner/phase-advance.ts#persistReflectionResolution:185-206`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:64-99`. `--seed 1` probes: `probe-year.out.json` (`snapshots:1825`, `duplicateTickCount:364`), `probe-detail.out.json` (`duplicateRows:364`, sample ids 270/271), `probe-core.out.json` (`replay.seekProbe`). `lat.md/runner-internals.md#Replay timelines and perturbation`, `lat.md/cli-and-operations.md#Replay and reporting`, `lat.md/simulation.md#Phase clock`.
