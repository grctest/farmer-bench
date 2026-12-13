# Stage 6 - Balance computation

Is `accountBalanceCents` the authoritative ledger sum used by the equality check?

## What works

- `accountBalanceCents` (`src/farmbench/engine/ledger.ts:409-426`) is the single reader used by the cash-parity check (`invariants.ts:1139`), by sale/settlement paths, and by the financial statements (`balanceSheetCents`, `profitAndLossCents`, `cashFlowCents`, `ledger.ts:462-514`). It reports the balance in each account's normal direction, so a credit to `cash` reduces spendable money.
- It fails loudly on an unknown account id or a missing account row (`ledger.ts:413-422`) rather than returning 0.

## What is broken

- `L-01` (Medium): `accountBalanceCents` reads `ledger.accounts[]`, the incrementally maintained aggregate rows - it never sums `ledger.postings`. `assertLedgerBalanced` (`ledger.ts:429-459`) checks only that aggregate debits equal aggregate credits overall and per posting; it never verifies that each aggregate row equals the sum of its journal entries. A tampered snapshot with a forged `cash` row (and a compensating forged row so totals still balance) passes both the hash check if the hash is recomputed and the hub, and `finance.cashCents` would then be "reconciled" to a lie. `validateEntries` (`ledger.ts:604-623`) - known account, unique account per posting, positive safe-integer amount - is also not re-applied on read, so a corrupt posting with a negative amount or unknown account can pass the sum checks.

## Exact fix

Recompute per-account debits/credits from `ledger.postings` inside `assertLedgerBalanced` and compare with `ledger.accounts`; export and reuse `validateEntries` for each posting; require unique non-empty `onceKey`s. Keep `accountBalanceCents` as the reader, but make it read a journal-derived view or prove the aggregates with the above.

## Verdict

Partially functional: the reader is authoritative by convention, not by construction.
