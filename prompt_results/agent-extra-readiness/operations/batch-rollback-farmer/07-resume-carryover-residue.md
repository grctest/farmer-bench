# 07 — Resume/carry-over residue

## Question
Do work-order carry-over fields inside `run.state` survive because `run` is held by reference?

## Documented intent
Docs: `scheduler.md#Carry-over and resume` — resume/carry-over fields live in `run.state` (workOrders, pausedDay, committedZones).

## Source-verified trace
`snapshot.run = session.run` (`session-snapshot.ts`:71) is the pre-batch **run object**. Tool commits replace the object: `dispatcher.ts`:1508 `nextRun = {...session.run, state: nextState}` then :1560 `session.run = nextRun`. Restore `session.run = snapshot.run` (`session-snapshot.ts`:106) therefore restores the pre-batch state object. Only `gridWorld.store` is deep-cloned; nested `run.state` mutation **in place** by a handler would survive.

## Runtime probe
Runtime-probed (`--seed 1`): after a mutating borrow + failing call, state hash identical and debt restored — consistent with the identity-swap analysis. No in-place mutator was exercised.

## Verdict
**PARTIAL (Medium):** work-order/carry-over fields are restored on the standard replacement path, but the guarantee depends on an unwritten immutability precondition. A handler that mutates nested `run.state` in place would leak across rollback.

## Finding and fix
Deep-clone `run.state` in the snapshot (`structuredClone` with care for maps/prototypes) and restore a fresh run object, or enforce/enforce-test no-in-place-mutation for handlers.

**Fix:** Medium
