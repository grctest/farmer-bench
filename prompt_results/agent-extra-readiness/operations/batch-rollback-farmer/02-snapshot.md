# 02 — Snapshot

## Question
Does `snapshotSessionMutable` deep-clone the grid store while holding `run` by reference, and what else does it capture?

## Documented intent
Docs: captures run identity, round counters, reflection counters, failure counts, locked calls, idempotency envelopes, transcript lengths, deep-cloned grid store and checkpoint.

## Source-verified trace
`session-snapshot.ts#snapshotSessionMutable`:67-99 captures `run: session.run` **by reference** (71), clones `roundsByPhase`, `failureCounts`, `lockedCalls`, `idempotency` maps (75-87), records transcript lengths (88-89), deep-clones `gridWorld.store` via `cloneGridStore` (90, 55-63), stores `checkpoint` from persistence (93-98).

## Runtime probe
Not probed (snapshot object inspected by source read).

## Verdict
**WORKS as described** — but `run`/`run.state` is not cloned, which is the residual seam in 07.

## Finding and fix
Document explicitly that state immutability (handler replacement) is a precondition of rollback correctness.

**Fix:**
