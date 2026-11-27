# Stage 2 — Mutable seam coverage

`restoreSessionMutable` must restore identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript lengths, grid state and the store checkpoint.

## Intent (docs)

`lat.md/runner-internals.md#Session snapshots and perturbation` claims the snapshot "captures every mutable seam"; `lat.md/engine-support.md#Zone commits and spatial health` describes the grid-cache obligations.

## Source-verified coverage

`SessionMutableSnapshot` (`runner/session-snapshot.ts:11-35`) and `snapshotSessionMutable` (`:67-99`) capture: `run`, `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase` (new Map), `reflectionPhase/Eligible/Requested/Day/YearIndex`, `reflectionTracker.{nextRevision,lastPostingCount}`, `failureCounts` (new Map), `lockedCalls` (new Set), `idempotency` (new Map), `transcriptLength`, `persistedTranscriptLength`, `gridStore` (deep clone), `lastReflectionResolved`, `toolNameCache`, and `checkpoint` (`lastCommitted ?? store.checkpointRun(runId)`).

`restoreSessionMutable` (`:102-160`) writes each field back, merges failure counts and locked calls monotonically (`:122-134`), truncates `session.transcript.length` and clamps `persistedTranscriptLength` (`:136-140`), clears and repopulates the grid store (`:141-144`), clears `rollupCache.entries` (`:147`), and calls `store.truncateRunAfter` with the saved checkpoint (`:151-159`).

## Uncovered seam

`ToolSession.harnessErrors` (`runner/dispatcher.ts:289`) is a mutable array: `appendHarnessFault(session.harnessErrors, ...)` at `:911` appends on handler faults, and `season/attempt.ts:642-644` copies it into the published attempt manifest. It is **not** in `SessionMutableSnapshot` and is never truncated on restore, so a fault raised during the failed batch survives the rollback into the manifest (F3).

`session.run` is assigned a fresh object on every state transition (`dispatcher.ts:712, 718, 1314, 1380, 1524, 1560`), so `session.run = snapshot.run` (`:106`) genuinely restores run identity rather than aliasing a mutated object.

## Verdict

**Works for the documented seams; one additional mutable seam leaks.** Fix in [findings-and-fixes.md](findings-and-fixes.md#F3).
