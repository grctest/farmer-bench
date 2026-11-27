# No half-applied mutation

**Verdict: GUARDED.** Rejected calls return before handlers; transactional batches roll back state and transcript together.

## Design intent

The prompt expects "the rejected call must leave state and ledger unchanged." [[lat.md/tools.md#Dispatcher sessions]] says a handler returns a replacement `FarmState` committed only after validation and idempotency checks.

## Source trace (source-verified)

- `src/farmbench/runner/dispatcher.ts:915` `invokeToolCore` evaluates boundary guards before `tool.invoke`; each rejection branch returns the original state envelope (`:930,959,978,992,1003,1128,1147`).
- `src/farmbench/runner/dispatcher.ts#invokeBatch` caps a round at `MAX_TOOL_CALLS_PER_ROUND = 12` (`limits.ts:13`), requires `end_phase`/`end_day` last, and rolls back state and transcript on the first failure ([[lat.md/tools.md#Dispatcher sessions]]).
- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` / `#restoreSessionMutable` capture all mutable seams (idempotency envelopes, transcript lengths, locks, grid store, store checkpoint); restore keeps failure counts and locks monotonic so a failed batch cannot erase strikes.
- `src/farmbench/engine/state/invariants.ts:104` `assertStateInvariants` runs on every tick/validation boundary; `src/farmbench/engine/ledger.ts:223` `assertLedgerBalanced` rejects an unbalanced ledger.
- `src/farmbench/engine/tick.ts:80` `runTick` checks invariants after the canonical system order; `facade.ts:268` `endPhase` short-circuits on bankruptcy/death (`:310-315`).

## Observed state changes / rejection codes (source-derived)

- A guard rejection returns the pre-call state and no ledger entry; the idempotency envelope is not committed for a rejected call.
- A batch failure restores the snapshot, including transcript truncation and durable rows via `truncateRunAfter` ([[lat.md/runner-internals.md#Session snapshots and perturbation]]).
- No half-applied mutation source path found in this collision set. `needs runtime confirmation` for a live before/after hash comparison.

## Assessment

Pass. No finding.
