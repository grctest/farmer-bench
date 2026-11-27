# Step 3 — Checkpoint arithmetic

**Source-verified** `src/farmbench/runner/session-commit.ts`:

- `mergeCommittedCheckpoint` (lines 62-75) merges `dayLogId`, `snapshotId`, `transcriptId` with `Math.max(current ?? 0, committed ?? 0)` — monotonic, never regresses on out-of-order commits.
- `commitSessionPhase` (lines 92-108) takes `slice = transcript.slice(persistedTranscriptLength)`, commits that exact slice with the grid snapshot callback, then sets `lastCommitted` from the merge and `persistedTranscriptLength = transcript.length`.
- Trimming (lines 109-116): if `transcript.length > MAX_TRANSCRIPT_ENTRIES` (5,000, `runner/limits.ts`), `drop = length - MAX`, `splice(0, drop)`, and `persistedTranscriptLength = max(0, persistedTranscriptLength - drop)`. The same delta is applied to the watermark, so no already-persisted line is re-sent and no unpersisted line is skipped.

## Ordering check

`recordTranscriptEntry` (`runner/dispatcher-transcript.ts:98-111`) appends to `session.transcript` when a tool result is produced; commits happen at phase resolution (`runner/phase-advance.ts:147,185`). Therefore all tool entries for a phase are present before the phase commit's slice is taken; entries appended after a commit are picked up by the next slice. The doc comment at `session-commit.ts:77-82` describes this correctly.

`recordTranscriptEntry` trims in-memory transcript when `persistence === undefined` (lines 103-111), without touching the watermark — safe because `commitSessionPhase` returns early when persistence is undefined (line 92).

## Verdict

Checkpoint merge, slice bounds, and trim deltas are **exact**. No off-by-one or duplication found. No fix proposed. `lat.md/runner-internals.md#Concurrency and commit helpers` accurately describes this arithmetic.
