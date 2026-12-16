# Stage 3 - Payment

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` (810), `#ecosystemSettlementCents` (380), `src/farmbench/tools/registry/advanced-systems.ts#settle_ecosystem_credits` (2206-2285).

## What works

`settle_ecosystem_credits` requires a verified, unsettled record, a known programme and an absent ledger once key, then posts cash debit / other income credit for `creditsIssued × credit_price_cents`, stamps the shared settlement marker and returns the payment. There is no caller price argument: the amount is `ecosystemSettlementCents`, not an input. A second call is `ALREADY_SETTLED`.

## What is broken

The payment is immediate cash rather than a receivable; that is consistent with the tool's description ("book the payment as other income"), so it is not a defect, but there is no collection stage to audit.

## Fix

None.
