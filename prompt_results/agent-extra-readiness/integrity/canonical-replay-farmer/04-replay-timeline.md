# Stage 4 — Replay timeline

Does `buildFullReplayTimeline` produce frames that reproduce the run exactly?

## Intent

`lat.md/runner-internals.md#Replay timelines and perturbation` says "Replay frames expose committed state for inspection" and names `buildFullReplayTimeline`, `seekCursor`, `formatFrameDiff`. `lat.md/cli-and-operations.md#Replay and reporting` says replay steps persisted runs; `lat.md/cli-commands.md#Replay, timeline, and diff` says timeline and diff expose changes over time. `lat.md/persistence-formats.md#Snapshot storage module` says tasks/memory are written "alongside the replay frame".

## What works

- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline:225-242` merges day logs, events and transcript into one chronologically sorted `RunTimelineEntry[]`: sort by `tick`, then `seq`, then `id`. **Probe A (seed 1):** 6 entries from shuffled inputs produced identical JSON (`deterministicAcrossOrder: true`).
- Real state frames do exist elsewhere: `src/farmbench/runner/replay-cursor.ts#openReplayCursor:64-91` maps `store.readSnapshotStates(runId)` into `ReplayFrame[]` carrying `tick`, `day`, `phase`, `stateHash` and full `state`; `seekCursor`, `diffFrames` and `formatFrameDiff` are consumed by `src/farmbench/cli/commands/replay.ts:28-50`.
- The two-run frame probe (probe C) showed 1460 per-tick hash frames from opening `fb1aed98…` to final `21cf24d5…` are **bit-identical** across two seed-1 runs — the deterministic engine is intact.

## What is broken or missing

- **`buildFullReplayTimeline` is not a state replay.** It takes pre-built `dayLogs`, `events` and `transcript` and only sorts/merges them (`replay-cursor.ts:225-242`); it never re-executes the engine, never checks a hash, and its entries carry no state. **Probe A:** `entriesHaveState:false`. Its only production caller is `src/farmbench/cli/commands/timeline.ts#runTimeline:78`, which reconstructs the inputs from persisted day logs and transcript (`timeline.ts:25-82`). The function therefore reproduces a *chronological evidence log*, not the run's state frames, despite the doc heading "Replay frames expose committed state".
- **Published helper with no caller.** `src/farmbench/runner/replay-cursor.ts#stepCursor:103-112` is exported and documented in `lat.md/runner-internals.md#Replay timelines and perturbation`, but a grep of `src/ scripts/ tests/` found only its definition — no live caller. The navigation half of the replay cursor is dead code.
- **No CLI path from `run` to frames.** `farmbench replay <dir>` / `timeline <dir>` require a persisted run directory; `farmbench run --seed 1` writes none ([06-rerun-probe.md](06-rerun-probe.md), finding F1).

## Fix

1. Either document `buildFullReplayTimeline` accurately as a "chronological evidence timeline" in `lat.md/runner-internals.md#Replay timelines and perturbation`, or extend `RunTimelineEntry` to include the committed `stateHash` from `openReplayCursor` and verify each frame with `canonicalHash(frame.state)` before emitting.
2. Wire `stepCursor` into `src/farmbench/cli/commands/replay.ts` (e.g. `--step <n>` navigation), or delete it and remove the docs reference.
3. Add a `farmbench replay --seed 1` operator path that builds and seals a run in one command, then compares frame hashes to the manifest; this makes the "frames reproduce the run exactly" claim testable from the public surface.

See findings F1, F7 in [findings-and-fixes.md](findings-and-fixes.md).
