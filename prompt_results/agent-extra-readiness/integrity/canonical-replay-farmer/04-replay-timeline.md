# Stage 4 - Replay timeline: do frames reproduce the run exactly?

## Contract (docs)

- `lat.md/runner-internals.md#Replay timelines and perturbation`: "`buildFullReplayTimeline` merges persisted day logs and events with the recorded transcript, sorting by tick, then sequence, then id; it is read-only, never re-invokes the model or engine, and never exposes the seed."
- `lat.md/cli-commands.md#Replay, timeline, and diff`: `diff` seeks both frames; `timeline` prints the chronological timeline; `replay --frames` emits frames with state hashes; `--resume` replays forward, and "a resumed replay whose state hash differs from the uninterrupted run exits 1" under `--strict`.
- `lat.md/architecture.md#Run persistence and archival`: every phase commit binds the serialized state to the day log, transcript slice and grid records.

## Code trace

### Timeline

`src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (line 320) concatenates `buildRunTimeline` entries and `transcriptToTimeline` entries, then sorts by `tick`, then `seq ?? MAX_SAFE_INTEGER`, then id. Its only caller is `src/farmbench/cli/commands/timeline.ts#runTimeline` (line 83), which is routed from `src/farmbench/cli.ts#runCli`. It returns metadata entries (`kind: day_log | event | transcript`), not states and not hashes.

### Frames

`src/farmbench/runner/replay-cursor.ts#openReplayCursor` (line 76) reads `RunStoreReader.readSnapshotStates` and builds frames `{index, tick, day, phase, stateHash, state}`. `readSnapshotStates` (`src/farmbench/persistence/run-store.ts` line 607) maps each row through `parseSnapshotRow` (`snapshot-storage.ts` line 338), which verifies the stored **raw** hash and runs `assertStateInvariants`, then returns `stateHash: stored ?? recomputed`. `--frames` (`src/farmbench/cli/commands/replay.ts#runReplayFrames`, line 47) prints those stored hashes; it never reads `manifest.json` or the attempt manifest.

### Resume

`src/farmbench/cli/commands/replay.ts#runReplayResume` (line 189):

1. `run = store.readRun(runId)` = newest snapshot state.
2. `snapshots = store.readSnapshotStates(runId)`; `resumeAt = snapshots.at(-1)` - always the newest.
3. A session is created from `resumeAt.state`, then advanced while `session.run.state.clock.ticks < targetTick`.
4. `target` is the newest snapshot with `clock.day <= untilDay`, i.e. at or **before** `resumeAt`, so `targetTick <= session ticks` and the while loop performs **zero** advances unless `--until-day` is omitted (then `targetTick = run.state.clock.ticks`, also zero).
5. `resumedStateHash = stateHash(session.run.state)` - canonical, domain-prefixed (`engine/facade.ts#stateHash`).
6. `uninterruptedStateHash = target?.stateHash ?? stateHash(run.state)` - when `target` exists this is the persisted **raw** hash from step 2.
7. `equal = resumedStateHash === uninterruptedStateHash`.

## What works

- The timeline merge is deterministic and read-only; it never re-invokes the model or engine.
- Day logs are decoded through the persisted-JSON validator, so malformed payloads fail the command instead of being dropped (timeline.ts lines 26-35, replay.ts lines 344-352).
- `seekCursor` correctly binary-searches the last frame at or before a tick, and `diffFrames` computes cash/NAV deltas from frame state (with safe-integer helpers) rather than from stored claims.
- `parseSnapshotRow` verifies both the stored state digest and the domain invariants on every frame read.

## What is broken or missing

### F-01 (Critical) `replay --resume` can never verify a frame

Two independent defects compound in `runReplayResume`:

1. **Hash-family mismatch.** `resumedStateHash` is `canonicalHash` (domain-prefixed), `uninterruptedStateHash` is the persisted raw SHA-256 (`snapshot-storage.ts#writeSnapshotImpl` line 73). For the same unchanged state they are different strings, so `equal` is `false` whenever a target frame exists.
2. **No replay happens.** The function resumes from the newest snapshot and only advances forward, so it can never reach an earlier target; when `--until-day` names the newest day or an earlier one the loop is a no-op. Without `--until-day` the two sides are the same state only if the snapshot already carries the session's `marketRhythm` seam: `createSession` calls `enableMarketRhythm` (`engine/market-rhythm.ts` line 183), which stamps `{ appliedReports: [] }` onto a state that lacks it, so a run persisted without a session (e.g. `persistScoredRun` for the scripted driver) hashes differently before any tool call.

Net effect: `--strict` exits 1 for every meaningful resume (always "different"), and exits 0 for a resume that did nothing. The documented probe "a resumed replay whose state hash differs from the uninterrupted run exits 1" is therefore not testing what it claims. The only test touching this path (`tests/unit/cli.test.ts` line 117) covers the "no committed snapshot at or before that day" error branch; no test covers a successful resume or the equality verdict.

### F-06 (High) The only canonical replay-equality harness is dead scaffolding

`src/farmbench/engine/authorized-probe.ts` defines `recordProbeCall`, `recordProbeTickHash`, `buildProbeDigest`, `probeDigestsMatch` and `assertProbeAuthorized` - exactly the "record tick hashes, build one canonical digest, compare two replays" primitive the farmer needs. None has a caller in `src/`, `scripts/` or `tests/` (verified by grep), and no artifact persists a probe digest. `lat.md/validity-evidence.md#Archive and drift comparison` says recording is gated by `assertProbeAuthorized`; nothing wires it. `PROBE_DIGEST_VERSION` is therefore a version of a format nothing writes.

### Frames are not cross-checked against the sealed manifest

`replay --frames` prints frames without ever reading `manifest.json` or the attempt manifest. The run manifest stores `canonicalHash(terminal state)`; the final frame carries the raw persisted hash. There is no command that answers "does the sealed manifest match the frames?". This is the same root cause as F-03/F-04 and is covered by F-01's fix below.

## Fix

For F-01, in `src/farmbench/cli/commands/replay.ts#runReplayResume`:
- start from the snapshot at or before `--until-day` (or the oldest snapshot when none is given), not from `snapshots.at(-1)`;
- compare like with like: either recompute `canonicalHash(target.state)` for `uninterruptedStateHash`, or compare persisted raw hashes on both sides (store `parseSnapshotRow`'s recomputed raw hash for the resumed state too);
- refuse `--until-day` earlier than the first snapshot instead of silently doing nothing.

For F-06: wire a probe command, e.g. `farmbench replay <dir> --probe --until-day N`, which records each tick's canonical state hash and compares `buildProbeDigest` of the resumed run against the digest of the recorded frames; or delete the module and the validity doc claim.

For the frames/manifest gap: have `runReplayFrames` load `<dir>/manifest.json`, require the final frame's `canonicalHash(frame.state)` to equal `manifest.stateHash`, and publish `manifestMatchesFrames: true|false` in the envelope.

## Evidence

| Claim | Citation |
| --- | --- |
| Timeline merge and sort | `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (lines 320-337) |
| Only caller | `src/farmbench/cli/commands/timeline.ts#runTimeline` (line 83) |
| Frames from stored raw hash | `src/farmbench/runner/replay-cursor.ts#openReplayCursor` (lines 84-101) -> `src/farmbench/persistence/run-store.ts#readSnapshotStates` (lines 607-632) -> `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 338-359) |
| Broken comparison | `src/farmbench/cli/commands/replay.ts#runReplayResume` (lines 261-264) |
| Canonical side | `src/farmbench/engine/facade.ts#stateHash` (lines 443-445) |
| Probe helpers uncalled | `src/farmbench/engine/authorized-probe.ts` (lines 62-126), no matches in `src/`, `scripts/`, `tests/` |
