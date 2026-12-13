# Stage 5 - Restore

`src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (`session-snapshot.ts:102`).

## Verified restore list

- `session.run = snapshot.run` (`:106`) - reference identity is reverted because the dispatcher always assigned a fresh run object per mutating call (`dispatcher.ts:1556`, `:1608`).
- Counters and phase state (`:107-121`), reflection tracker (`lastPostingCount` exact, `nextRevision` monotonic `Math.max`, `:116-121`).
- `failureCounts` and `lockedCalls` are **merged monotonically** (`:122-134`), deliberately: a failed batch must not erase its own strikes (documented in `lat.md/runner-internals.md#Session snapshots and perturbation` and commented at `:122`).
- `idempotency` map replaced with the snapshot copy (`:135`).
- `transcript.length = snapshot.transcriptLength` (`:136`) and `persistedTranscriptLength = min(...)` (`:137`).
- Grid store cleared and refilled from the deep clone; rollup cache entries cleared (`:141-147`).
- `snapshotCache = null` (`:150`).
- Durable rows truncated after the checkpoint and `lastCommitted` reset (`:151-159`).

## What works

- `checkpointRun` never returns `null` in practice (`MAX(id) ?? 0`, `persistence/run-store.ts:1043-1068`) and `createRun` writes an opening snapshot (`run-store.ts:328-347`), so the truncate branch always has watermarks when persistence is attached. The `checkpoint === null` skip only applies to sessions without persistence, which have no rows.
- The unit contract test asserts state, transcript, day logs and snapshots are restored (`tests/unit/runner/invoke-batch-rollback.test.ts:17`).

## What is not restored

- `session.harnessErrors` - finding F1.
- Transcript entries dropped by `commitSessionPhase`'s 5 000-entry splice (`session-commit.ts:109-115`) cannot be reconstructed from a length - finding F2.
- `gridWorld.lastStats` and rollup counters - finding F3.

## Fix

Extend the snapshot with `harnessErrors: [...session.harnessErrors]`, a shallow `transcript` copy (or the dropped prefix), and reset the two diagnostics in `restoreSessionMutable`; keep the monotonic merges unchanged.
