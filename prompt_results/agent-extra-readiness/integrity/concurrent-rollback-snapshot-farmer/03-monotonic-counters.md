# Stage 3 — Monotonic counters

Question: do failure counts and locked calls stay monotonic so the 3-strike lock survives a restore?

## What works

- On restore, the current `session.failureCounts` entries are merged into the snapshot map with `max`, and every current `lockedCalls` key is added to the snapshot set before they are reassigned (source-verified, `session-snapshot.ts` lines 136–151). A failed batch therefore cannot erase the strikes it earned, so three failing batches still reach `LIMIT_REACHED`.
- The comment states exactly this invariant, and `invokeToolCore` enforces the three-strike lock by canonical failure key (object-key order independent).

## What is broken or missing

- `idempotency` is restored non-monotonically (correct: envelopes for rolled-back calls must be dropped so a retry re-executes against the restored state). This is a deliberate asymmetry worth documenting.

## Evidence

- Source-verified: `session-snapshot.ts` lines 136–151; `dispatcher.ts` failure-key logic.
