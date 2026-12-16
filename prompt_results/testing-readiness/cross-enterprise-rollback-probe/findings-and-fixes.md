# Findings and fixes - cross-enterprise rollback probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - HIGH (contract/documentation): batch rollback is documented but not implemented

- Where: `src/farmbench/runner/dispatcher.ts#invokeBatch` (1799 snapshot, 1812-1822 independent loop, no restore); stale claims in `lat.md/tools.md#Dispatcher sessions` and `lat.md/runner-internals#Session snapshots and perturbation`; current semantics in `CHANGELOG.md` ("Batched tool calls now apply independently in order").
- Why it matters: a batch that mints a lot in call 1 and fails in call 2 leaves the mint committed. An operator or agent trusting the docs will assume the opposite, and the prompt's atomic-undo criterion cannot pass.
- Fix: update both `lat.md` sections to the independent-application contract (stating that the snapshot in `invokeBatch` is only for idempotency/round bookkeeping), and point at the CHANGELOG comparability note. If atomic batches are still wanted, restore rollback behind an explicit option and call `restoreSessionMutable(session, snapshot)` on failure; otherwise drop the unused re-export.

## F2 - LOW: module-level side effects are outside any rollback

- Where: `src/farmbench/engine/spatial/grid-tick.ts` (`gridStore`, `pendingZoneCommitDeltas`), `src/farmbench/runner/scenario-library.ts` (`lensSeedProfitability`).
- Why it matters: even if batch rollback were restored, `SessionMutableSnapshot` covers the session's grid store and idempotency map, but not other process-global maps. A handler that queues a zone delta before throwing could leak it into the next tick or session.
- Fix: move process-global mutable state into the session/world object, or add explicit cleanup keys to the snapshot.

## F3 - LOW: failed calls are cached on the single-call path but not in batches

- Where: `invokeToolInternal` (1069 caches every final envelope) vs `invokeBatch` (1842-1855 caches only `ok`).
- Why it matters: retry semantics differ by entry point; a cached failure on the single path never re-evaluates, while a batch failure retries cleanly.
- Fix: unify: cache only successes (or key failures with the round).

## Checks that held

- A single handler is atomic: a throw or a failed invariant check commits no state, ledger or catalog references.
- Batch calls apply in order and later calls see earlier reservations.
- Only one round is charged per batch; phase closure happens at the round limit.
- Failed calls are not cached in a batch, so a retry with the same id either completes once or rejects with a specific code.
- NAV and the canonical state hash are pure folds of committed state; a rejected call leaves both unchanged.
