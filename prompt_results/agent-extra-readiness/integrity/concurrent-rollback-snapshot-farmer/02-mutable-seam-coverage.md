# Stage 2 — Mutable seam coverage

Does `restoreSessionMutable` restore every seam a snapshot takes?

## Intent (docs)

`lat.md/runner-internals.md#...`: "captures every mutable seam: run identity, round counters, reflection tracker counters, failure counts, locked calls, idempotency envelopes, transcript lengths, a deep-cloned grid store and the store checkpoint."

## Source-verified

- `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot:11-35` covers `run`, `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase`, reflection flags/day/year/tracker, `failureCounts`, `lockedCalls`, `idempotency`, `transcriptLength`, `persistedTranscriptLength`, `gridStore`, `lastReflectionResolved`, `toolNameCache`, `checkpoint`. **[source-verified]**
- `snapshotSessionMutable:67-99` deep-copies maps/sets and clones the grid; `restoreSessionMutable:102-160` writes every field back, truncates the transcript, clears `snapshotCache`, and truncates durable rows to the checkpoint. **[source-verified]**
- Missing seam: `ToolSession.harnessErrors: HarnessFault[]` (`dispatcher.ts:291`, initialized `:443`, appended `:914`) is copied into the attempt manifest (`season/attempt.ts:641-643`, `providers/session.ts:314-316`) but is absent from both snapshot and restore. **[source-verified]**

## Verdict

**Partial.** All documented seams are restored; one additional mutable seam (`harnessErrors`) leaks across rollback into failure evidence (F3).
