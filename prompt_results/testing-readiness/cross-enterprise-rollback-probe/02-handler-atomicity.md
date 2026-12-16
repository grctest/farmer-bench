# Handler atomicity

## What the design promises

- `lat.md/invariants.md#Invariant hub`: the hub is the only entry point and never repairs state; corruption fails at the phase boundary.
- `lat.md/finance.md#Ledger`: a posting that does not balance is rejected outright.

## What the code does (source-verified)

- `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls `tool.invoke(state, args, context)` inside `try`. A handler builds a complete replacement `FarmState`; only `result.state` is ever committed.
- On a throw (1555-1574) the dispatcher classifies and returns a rejection - `session.run` is unchanged.
- On a returned state it runs `assertStateInvariants(nextState)` and `assertNoCatalogReferences(nextState, catalog)` (1618-1640); a failure becomes `VALIDATION_ERROR`/`INVARIANT_VIOLATION` and the state is not committed.
- Ledger postings happen inside handlers via `postLedgerEntry`, which rejects unbalanced entries; because the ledger is part of the returned state, a rejected handler's posting is not committed either.
- Within one handler, mint-and-consume is therefore atomic: either the whole replacement state (including both enterprises' effects) commits or none does. The failure mode the prompt describes is only reachable when the mint and the consume are **separate calls** in one batch.

## Verdict

PASS for per-handler atomicity. Cross-call atomicity is not provided (see 01).
