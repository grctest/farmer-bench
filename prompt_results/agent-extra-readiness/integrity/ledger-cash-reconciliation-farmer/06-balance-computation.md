# Stage 6 — Balance computation

Question: does `accountBalanceCents` compute the ledger cash sum that must equal `finance.cashCents`?

## What works

- `src/farmbench/engine/ledger.ts#accountBalanceCents` takes the account's normal direction: debit-minus-credit for asset/expense, credit-minus-debit for liability/equity/income, and throws on an unknown account or missing account row (source-verified, lines 418–435). Cash is an asset, so cash balance = debits − credits.
- The hub compares exactly that value with `finance.cashCents` in `assertSummaryInvariants` (line ~212) and in `assertLedger` (line ~1154).
- `assertLedgerBalanced` independently checks that the whole account set has equal total debits and credits and that the journal reconciles to the account totals (lines 438–480+).

## What is broken or missing

- Nothing; the computation is authoritative and total.

## Evidence

- Source-verified: `ledger.ts` lines 418–480.
