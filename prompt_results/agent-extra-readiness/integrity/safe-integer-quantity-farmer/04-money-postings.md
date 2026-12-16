# Stage 4 — Money postings

Question: do all cash and price fields remain non-negative safe integers after each posting?

## What works

- `src/farmbench/core/money.ts#assertSafeInteger` rejects unsafe values and normalizes `-0`; `addSafeIntegers` checks both operands and the sum; `applyRatioHalfEven` re-asserts after bigint rounding (source-verified).
- `src/farmbench/engine/ledger.ts#postLedgerEntry` validates posting entries and `assertLedgerBalanced`; the hub checks `finance.cashCents` is a safe integer and non-negative counters (debt, line, term-loan balances, inventory values).
- Money is deliberately signed: cash can be negative (overdraft) and `finance.cashCents` is only required to be a safe integer, while physical quantities and debt are non-negative.

## What is broken or missing

- The prompt's "non-negative money field" premise is too strong: negative cash is legal and the hub allows it. The correct contract is safe-integer money, non-negative for quantities/debt (documented).

## Evidence

- Source-verified: `money.ts` lines 1–90; `invariants.ts` lines 207–240, 1540–1562.
