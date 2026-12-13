# Stage 7 - Hub assertion

Does `assertStateInvariants` actually invoke the ledger balance check on each posting, not just on demand?

## What works

- The hub calls `assertLedger` unconditionally (`src/farmbench/engine/state/invariants.ts:166`), and `assertLedger` calls `assertLedgerBalanced` plus the cash-parity check (`invariants.ts:1137-1145`).
- The hub's live callers cover every mutation boundary: dispatcher commit (`dispatcher.ts:1540`), tick (`tick.ts:117`), facade create/restore/phase (`facade.ts:218,278,337`), effects (`effects.ts:115`), scheduler commit (`scheduler/index.ts:1549`), scenario build (`scenario.ts:826`) and snapshot read (`snapshot-storage.ts:344`).
- `postLedgerEntry` itself calls `assertLedgerBalanced` on every posting (`ledger.ts:255`), so even a path that never reached the hub would still reject an unbalanced journal.
- The batch dispatcher routes each call through the same hub and rolls the batch back on failure (`dispatcher.ts:1675-1760`).

## What is missing

- The check runs per posting and per boundary, but (per `L-01`) it proves only aggregate self-consistency, not journal-to-aggregate equality. The hub assertion is live; its ledger delegate is the weak link.
- `L-02`: `assertLedger` reconciles term loans only - not the operating line or aggregate debt.

## Verdict

Functional invocation; partially functional strength.
