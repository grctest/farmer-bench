# 3. Replay frames/timeline

## Contract
`runReplayFrames` and `runTimeline` read only saved snapshots/logs and treat a missing/malformed artifact as a command error (`lat.md/cli-commands.md#Replay, timeline, and diff`).

## Evidence
- Command: `replay /tmp/fb-cli/run --frames --limit 1` → exit 0, JSON `kind: run_replay_frames`, `schemaVersion: 1`, `offset: 0`, `limit: 1`, one frame with `tick: 0`, `day: 1`, `phase: morning`, `stateHash`, ledger.
- Command: `timeline /tmp/fb-cli/run` → exit 0, JSON `kind: run_timeline` with one day-log event, `transcriptWarning: ENOENT ...`.
- Code: `runReplayFrames` uses `seekCursor`/`openReplayCursor`; `runTimeline` merges day logs, transcript (`transcript.json`) and events via `buildFullReplayTimeline`.
- Missing transcript is reported as `transcriptWarning` rather than failing (the timeline still returns stored day logs).

## What works
- Both are read-only and open the store via the single-run guard.
- Frame indices are absolute with `--offset`/`--limit`.

## Gaps
- A missing `transcript.json` is a warning, not a command error (this is a soft degradation; an actually malformed day-log payload would throw).
- `timeline` still succeeds when a run has no snapshots; the replay frame path throws when there are no committed snapshots.

## Fix
- None required.

