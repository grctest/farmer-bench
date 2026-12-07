# Stage 7: Replay probe

Does a full replay produce each row exactly once, with no skips or duplicates?

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | replay cursor and diff views |
| Reachable | Yes | |
| Executed | source-verified (no probe) | |
| Effective | Yes for committed snapshots | ordered, unique |
| Observable | Yes | `formatFrameDiff` |
| Settled/durable | Yes | |
| Repeatable | Yes | |

## Trace

- `openReplayCursor` pages committed snapshots (`replay-cursor.ts:75-102`).
- `seekCursor` binary-searches tick-ordered frames (`125-146`).
- `diffFrames`/`diffAllIds` report added and removed posting/event/notice ids between frames (`174-311`).

## What works

Replay over surviving snapshots is lossless and duplicate-free by construction (unique ids, deterministic order).

## What is broken or missing

Replay is snapshot-based; the ledger/event tables are not bounded by the same range, so a separate row export can disagree with replay after a rollback (F-07-2). The cursor lag of stage 3 is not visible.

## Fix

Use one committed range for both replay and row export.
