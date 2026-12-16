# Stage 2 — Mutable seam coverage

Question: does `restoreSessionMutable` restore identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript lengths, grid state and the store checkpoint?

## What works

- `SessionMutableSnapshot` in `src/farmbench/runner/session-snapshot.ts` declares exactly those seams: `run`, `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase`, reflection flags/day/year, reflection tracker revision/posting count, `failureCounts`, `lockedCalls`, `idempotency`, `transcriptLength`, `persistedTranscriptLength`, `gridStore`, `lastReflectionResolved`, `toolNameCache` and `checkpoint` (source-verified, lines 14–42).
- `restoreSessionMutable` assigns each back, truncates `session.transcript.length`, sets `persistedTranscriptLength = min(saved, transcriptLength)`, replaces the grid store with the cloned entries, clears the rollup cache, nulls `snapshotCache`, and calls `store.truncateRunAfter(runId, checkpoint)` then reuses the checkpoint as `lastCommitted` (lines 114–166).
- `checkpoint` falls back to `store.checkpointRun(runId)` when no `lastCommitted` exists, so a first-batch failure still has a durable boundary.

## What is broken or missing

- `run` is stored by reference (`run: session.run`), not cloned. This is correct only because `FarmState` is treated as immutable (every writer returns new objects). A single in-place writer would defeat the rollback (F1).

## Evidence

- Source-verified: `session-snapshot.ts` whole file.
