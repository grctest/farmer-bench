# 02 — Snapshot

## Question
Does `snapshotSessionMutable` deep-clone the grid store while holding `run` by reference, and what else does it capture?

## Documented intent
`lat.md/runner-internals.md#Session snapshots and perturbation`: capture all mutable session seams for transactional rollback.

## Source-verified trace
`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:67-99` captures `run: session.run` **by reference** (`:71`), clones `roundsByPhase`, `failureCounts`, `lockedCalls`, `idempotency` maps (`:75-87`), records `transcriptLength`/`persistedTranscriptLength` (`:88-89`), deep-clones `gridWorld.store` via `#cloneGridStore:55-63` and `#cloneGridEntry:38-52` (`:90`), stores the reflection tracker snapshot (`:81-84`), `lastReflectionResolved`, `toolNameCache`, and a persistence `checkpoint` (`:93-98`).

## Verdict
**WORKS as described (source-verified).** `run`/`run.state` is deliberately not cloned — this is the residual seam examined in `07-resume-carryover-residue.md`.

## Fix
Document the immutability precondition explicitly; optionally deep-clone `run.state` for full coverage.

**Evidence:** source-verified (`session-snapshot.ts#snapshotSessionMutable`, `#cloneGridStore`, live caller `dispatcher.ts#invokeBatch:1656`).
