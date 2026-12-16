# Batch semantics

## What the design promises

- `lat.md/tools.md#Dispatcher sessions`: "`invokeBatch` runs multi-call rounds transactionally with rollback."
- `lat.md/runner-internals#Session snapshots and perturbation`: "Batch rollback snapshots every mutable seam" and `restoreSessionMutable` implements transactional batches.

## What the code does (source-verified)

`src/farmbench/runner/dispatcher.ts#invokeBatch` (1766-1858):

1. Rejects a misplaced `end_phase`/`end_day` (`PHASE_ADVANCEMENT_NOT_FINAL`) and a multi-call certification exam (`VALIDATION_ERROR`), both without charging a round.
2. Takes `snapshotSessionMutable(session)` - used only for `preCached` detection, the phase/round comparison and idempotency keys.
3. Loops `invokeToolInternal(..., countRound: false)` over the calls, pushing each envelope. An earlier call's state is visible to later calls.
4. Charges one round for the batch if any call was uncached and the phase did not advance.
5. Closes the phase at the round limit, then marks cached/fresh results.

There is no `restoreSessionMutable` call in the loop or the error paths; the only caller of `restoreSessionMutable` in the whole repository is `tests/unit/zz-todo-v3-contracts.test.ts`. The dispatcher merely re-exports it (dispatcher.ts:103-111).

## Consequence

A batch `[mint_lot, fail]` leaves the minted lot, its cash and its ledger posting committed; the second call returns its rejection. The prompt's "clean rollback ... successful outcome" is no longer the system's contract, and the two `lat.md` sections are stale.

## Verdict

Documented behaviour (CHANGELOG) wins over stale docs: independent application is the current contract. See F1.
