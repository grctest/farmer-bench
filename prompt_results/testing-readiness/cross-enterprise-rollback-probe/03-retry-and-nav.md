# Retry and NAV

## What the design promises

- `lat.md/runner-internals#Session snapshots and perturbation`: idempotency envelopes make a retry safe.
- `lat.md/scoring.md#NAV and outcomes`: NAV is a fold of committed state, so an unchanged state has an unchanged mark.

## What the code does (source-verified)

- Idempotency key = `native:<roundsUsed>:<canonicalHash(name,args,phase,day,year)>` or `content:<callId>:<hash>` (`dispatcher.ts#idempotencyKey`, 922-940).
- In a batch, only successful envelopes are stored: `if (result.ok) session.idempotency.set(cacheKey, updated)` (1842-1855). A failed call is not cached, so a retry with the same call id re-executes rather than replaying the failure.
- A retried successful call with the same call id and args in the same phase/day returns the cached envelope with `dedupe: 'cached'` and does not re-run the handler - no second cash or lot movement.
- `end_phase`/`end_day`/multi-day sleep clear `failureCounts`, `lockedCalls`, `idempotency` and `callIdFingerprints`, so the next phase starts a fresh retry space.
- NAV (`computeNav`) and the state hash are pure folds of `session.run.state`; a rejected call leaves them identical, while a committed call changes them exactly by its posting (reconciled by `reconcileNavBreakdown`).

## Verdict

PASS for retry semantics and NAV integrity. Note the asymmetry with the single-call path, which caches failures too (see the guard-collision record F3).
