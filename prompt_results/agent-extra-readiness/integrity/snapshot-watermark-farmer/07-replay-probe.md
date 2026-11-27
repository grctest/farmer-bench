# Stage 7 — Replay probe

**Design claim.** `lat.md/runner-internals.md#Replay timelines and perturbation`: a full replay produces each row exactly once, with no skips or duplicates.

**Source-verified behavior.**
- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (`:225-242`) merges `buildRunTimeline(dayLogs, events)` with `transcriptToTimeline(transcript)` and sorts by `tick`, then `seq` (`entry.seq ?? MAX_SAFE_INTEGER`), then `id` string (`:235-241`). The sort key is a total order and each input entry contributes exactly one output entry; no de-dup or skip logic exists, so duplicates in input would be preserved rather than hidden.
- Live caller `cli/commands/timeline.ts:78-82` builds the timeline from store day logs, events, and transcript entries; `run-store.ts#readSnapshotStates` (`:582-607`) provides paged, hash-verified snapshot frames.
- `replay-cursor.ts#seekCursor` (`:115`) positions by tick and `#formatFrameDiff` (`:317`) renders changes; both operate on the sorted timeline.
- Test specification: `tests/unit/persistence/integrity.test.ts:366` ("replay cursor pages snapshots and seeks by tick").

**What works.** Deterministic ordering and one-to-one mapping from persisted rows to timeline frames; content-addressed inserts prevent duplicate evidence rows; `parseSnapshotRow` prevents a tampered frame from entering replay.

**What is broken/missing.** The audit did not execute a fixed-seed double replay (bun unavailable). No dispatcher tool exposes replay frames to the persona; only the CLI `timeline` command does. If evidence rows from a rolled-back suffix remain (Stage 6), a "full replay" that reads evidence tables directly can surface events absent from the replayed state — an observable duplicate-in-time semantics issue, though not a cursor skip.

**Fix.** Add a public `get_replay_frame(tick)` tool that derives frames from snapshot states (the authoritative frame source) and uses evidence rows only for attribution, and add a fixed-seed double-run golden test that compares frame hashes.

**Evidence class:** source-verified. No runtime probe run.
