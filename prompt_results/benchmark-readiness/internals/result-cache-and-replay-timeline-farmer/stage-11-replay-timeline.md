# Stage 11 — Replay timeline

## Promise

`buildFullReplayTimeline` merges day logs/events/transcripts deterministically, and `seekCursor` / `formatFrameDiff` expose frame deltas without re-running.

## Observed

`src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` builds the base timeline, converts transcripts, and sorts by `tick`, then `seq` (missing sequence last), then `id`. It never invokes the engine or model and its output carries no seed field. `openReplayCursor` reads committed snapshots; `seekCursor` binary-searches the last frame `<= tick` and throws for negative/non-integer ticks. `diffFrames` computes cash/NAV deltas plus posting/event/notice/lot/work-order changes.

Probe:
```
timeline order 0:day_log:day-log:0:1:mornin | 1:transcript:transcript:undefin | 3:day_log:day-log:0:1:night:
seek 0 1 THREW RangeError
diff 0 3 cash 0 nav 0
formatFrameDiff lines 2
```
Ordering is deterministic and `seekCursor` throws on a negative tick. Live callers: `src/farmbench/cli/commands/timeline.ts:83`, `src/farmbench/cli/commands/replay.ts:162-193`, and the observation tool at `src/farmbench/tools/registry/observe.ts:842`.

## Verdict

**Works.** Replay reads committed state only, ordering is deterministic and diffs are computed without re-running.

## Fix

None.
