# Stage 7 — Hub assertion

Question: does `assertStateInvariants` actually invoke the ledger balance check on each posting, not just on demand?

## What works

- The cheap tier `assertSummaryInvariants` (invoked after every tick in every phase by `src/farmbench/engine/tick.ts`) checks `accountBalanceCents(ledger,'cash') === finance.cashCents` and safe-integer cash (source-verified, lines 207–217).
- The full hub's `assertLedger` (lines 1150–1160) repeats the equality plus `assertLedgerBalanced`, unique posting ids and the monotonic `POST-` sequence; it runs at every tool commit (`dispatcher.ts` line 1620), every Night tick (`facade.ts#endPhase`), run creation/restore and every persisted snapshot read (`snapshot-storage.ts#parseSnapshotRow`).
- `postLedgerEntry` itself enforces balanced entries on every posting.

## What is broken or missing

- The check runs at boundaries, not inside `postLedgerEntry`; between a posting and the caller's cash sync the pair can be transiently unequal (F1). No committed state can hold that mismatch.

## Evidence

- Source-verified: `tick.ts`; `invariants.ts` lines 207–217, 1150–1160; `dispatcher.ts` line 1620; `snapshot-storage.ts#parseSnapshotRow`.
