# 04 — Replay timeline: do frames reproduce the run deterministically?

## Contract

`lat.md/runner-internals.md#Replay timelines and perturbation`: `buildFullReplayTimeline` "merges persisted day logs and events with the recorded transcript, sorting by tick, then sequence, then id; it is read-only, never re-invokes the model or engine, and never exposes the seed." `lat.md/persistence.md#Run store` says every phase commit binds the serialized state and `state_hash` to the day log and transcript slice so replay restores one coherent frame.

## Source trace

- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (`replay-cursor.ts:320-338`) builds `buildRunTimeline(dayLogs, events)`, converts transcript entries, and sorts with comparator `tick → seq → id`.
- `openReplayCursor` (`replay-cursor.ts:88-111`) reads `readSnapshotStates` (persisted snapshots) into frames (index, tick, day, phase, `stateHash`, `state`); `seekCursor` binary-searches by tick; `formatFrameDiff` renders diffs.
- `storeTranscriptFingerprint` (`runner/timeline.ts`) hashes optional entry fields; the CLI `timeline` command (`cli/commands/timeline.ts:83`) is the only production caller of `buildFullReplayTimeline`.
- Snapshot rows store the **raw SHA-256** of the canonical string (`persistence/snapshot-storage.ts:75-76`), which is a different family from `canonicalHash` (crosswalk in `validity/state-identity.ts`).

## Probe evidence (`runtime-probed`, seed 1)

A persisted run was created (`openRunStore`, `store.createRun`), a session committed `end_phase` + `advance_one_day`, then day logs (4), transcript (1) and events (0) were read from the store:

- `buildFullReplayTimeline` called twice → `JSON.stringify` outputs identical (`deterministicJsonEqual: true`), 5 entries, kinds `day_log` and `transcript`, tick-monotonic (`true`).
- Replay frames: 5 frames; `framesHashIsRawSha256: true`, `framesHashIsCanonical: false` — frame hashes equal `sha256HexUtf8(canonicalStringify(frame.state))`, not `canonicalHash(frame.state)`.
- Latest persisted snapshot equals the live session state (`canonicalStringify(latest) === canonicalStringify(session.state)`) and their facade hashes match.
- `seekCursor` returns position 0 for frame 0; `cursorFrame` returns that frame.
- No seed appears in timeline entries or frames.

## What works / what is broken

- **Works:** replay is deterministic, read-only, seed-free, and frame states/hashes reconstruct the exact committed snapshots.
- **Gap (low):** `buildFullReplayTimeline` has no agent-facing tool — only the `timeline` CLI calls it (findings F5).
- **Trap (low):** the frame `stateHash` family differs from the observation envelope family (findings F4); a naive equality check between them fails even when the state is identical.

## Fix

Expose `canonicalStateHash` + `stateHashFamily` on `ReplayFrame` (F4). If in-season verification is in scope, add a read-only replay tool over the store (F5).

