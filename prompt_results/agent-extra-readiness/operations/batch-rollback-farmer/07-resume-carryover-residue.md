# 07 — Resume/carry-over residue

## Question
Do work-order carry-over fields inside `run.state` survive because `run` is held by reference?

## Documented intent
`lat.md/scheduler.md#Carry-over and resume`: resume/carry-over fields (`workOrders`, `pausedDay`, `committedZones`) live in `run.state`.

## Source-verified trace
`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:71` holds the pre-batch `run` object; `#restoreSessionMutable:106` reassigns `session.run = snapshot.run`. Standard tool commits replace the object rather than mutate in place (`dispatcher.ts:1508` `nextRun = {...session.run, state: nextState}`, `:1560` `session.run = nextRun`), so the captured reference restores the pre-batch state tree. Only `gridWorld.store` is deep-cloned: a handler that mutates nested `run.state` in place would leak across rollback.

## Runtime probe
**runtime-probed:** `--seed 1` mutating borrow + failing call → state hash identical and debt restored, consistent with the identity-swap analysis. No in-place mutator was exercised.

## Verdict
**PARTIAL (Medium).** Work-order/carry-over fields are restored on the standard path, but correctness depends on an unwritten handler-immutability precondition.

## Fix
Deep-clone `run.state` in the snapshot and restore a fresh run object, or enforce/test a no-in-place-mutation rule for handlers.

**Evidence:** source-verified (`session-snapshot.ts:71,106`, `dispatcher.ts:1508,1560`) + runtime-probed.
