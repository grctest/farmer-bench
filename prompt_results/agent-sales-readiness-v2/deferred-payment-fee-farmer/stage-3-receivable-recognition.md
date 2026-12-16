# Stage 3 - Receivable recognition

- Status: **works**, but gross of the (uncharged) fee.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `marketing-contracts.ts:1269`, `:1291`, `:1460-1468`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## What works

When a deferred-pay contract delivers, the settlement posts the crop sale and books the proceeds to `receivables` (not cash) for the contract's receivable amount, and stamps `receivableCents` on the contract. Recognition happens once per contract at delivery, from state-derived price, not a caller amount.

## What is broken

The receivable is the gross settlement - no storage fee is netted at recognition (stage 2). There is also no separate storage-fee expense line, so the fee cannot be deducted later without a second posting.

## Fix

Recognize `receivable = gross - fee` and post the fee once, or keep gross and post the fee at collection beside the haircut (but never both).
