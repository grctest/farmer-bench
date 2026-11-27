# Step 3 — Verify transactional behavior

Ensure a rejected tool call or batch leaves no partially applied mutation.

## Source-verified rollback chain

`src/farmbench/runner/dispatcher.ts#invokeBatch` (`:1606-1697`):

1. Rejects oversized/misplaced batches before touching state (`:1610-1634`).
2. Captures `snapshotSessionMutable(session)` plus `snapshotPhaseFor` and per-call idempotency cache flags (`:1635-1643`).
3. Runs each call with `invokeToolInternal(..., false)` (`:1645-1653`). On the first failure it calls `restoreSessionMutable(session, snapshot)` (`:1655`) and optionally charges one round, then breaks (`:1656-1667`).
4. Caches results only when every call succeeded (`:1692-1694`), so a rolled-back batch cannot leave success entries in the idempotency map.

`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` (`:67-99`) captures `run`, round counters, reflection fields, failure counts, locked calls, idempotency, transcript/persisted lengths, a deep-cloned grid store and a store checkpoint. `restoreSessionMutable` (`:102-160`) restores all of them, makes failure counts and locked calls monotonic (`:122-134`), clears the roll-up cache (`:145-147`), resets `snapshotCache` (`:150`) and calls `store.truncateRunAfter(runId, checkpoint)` (`:151-159`). `lat.md/runner-internals.md:43-45` documents the intent.

A single `invokeToolCore` rejection path is also non-mutating: `validateToolArgs` runs before any handler (`:1203-1228`) and `rejectedToolEnvelope` charges a round but performs no state write (`:663-673`).

## Source-verified caveat

The comment at `dispatcher.ts:1663-1665` says the rollback also reverts "store writes and transcript tail together" and that "ledger/event rows are content-addressed and converge on retry". The code backs this: transcript length is restored (`:136-140`), durable rows truncated to checkpoint (`:151-159`), and `persistence-formats.md:73` describes content-addressed inserts making re-persistence idempotent.

Returned envelopes for calls that succeeded before the failing call still carry `ok: true` (`:1644-1654`) even though their state was rolled back. This is an observable API inconsistency but does not leave partial state; recorded as a low-severity finding (F4).

## Runtime-probed

`bun test tests/unit/runner/invoke-batch-rollback.test.ts` (with two other boundary suites) → 31 pass / 0 fail (19.20s).

## Proposed changes

F4 in [findings-and-fixes.md](findings-and-fixes.md). Do not change rollback ordering or retry semantics to address it without explicit operator approval.
