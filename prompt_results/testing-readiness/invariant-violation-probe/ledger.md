# Ledger

Checks `assertLedgerBalanced` rejects unbalanced postings and handles negative/overflow money.

## Documented intent
- `lat.md/finance.md`: balanced ledger on every posting; `core/money.ts` / `core/units.ts` guard overflow.

## Current source
- Hub calls `assertLedger` (`state/invariants.ts:1001`) which rejects cash/ledger mismatch. `[source-verified]`.
- `assertLedgerBalanced` structural checks are intact; `core/money.ts` guards non-finite/unsafe integer values. `[source-verified]`.

## Finding
None reproduced. `[source-verified]`.

## Verdict
**Pass.**
