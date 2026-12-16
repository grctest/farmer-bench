# Stage 7 — Ledger reconciliation

Question: confirm cash and `other_income` move exactly once for the record.

## What works

- Both paths post the identical balanced pair: debit `cash`, credit `other_income`, for `paymentCents`, under the identical once-key `ecosystem:<recordId>` (`ecosystem-markets.ts#ecosystemSettlementOnceKey`). The ledger's once-key check is the final authority, and `finance.cashCents` is re-derived from `accountBalanceCents(ledger,'cash')` in the tool path.
- The hub reconciles cash against the ledger at every commit, so a mismatch would be rejected.

## What is broken or missing

- Nothing; the pair is identical and single-keyed.

## Evidence

- Source-verified: `advanced-systems.ts` lines 2260–2290; `financial-lifecycle.ts` lines 260–290; `ledger.ts#postLedgerEntry`.
