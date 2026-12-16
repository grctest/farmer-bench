# Stage 3 — Receivable posting

Question: does a deferred payment post a receivable without disturbing cash, then settle it into cash at Night?

## What works

- Deferred-pay/forward collection paths post to `receivables` and settle through `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` in the Night settlement chain (`finance-system.ts`), with the buyer-default haircut applied (`BUYER_DEFAULT_HAIRCUT_PCT`).
- Term-loan and obligation postings use `accounts_payable`/`term_loan` and settle in the lending tail; cash is derived from the ledger after each posting (source-verified `finance-night.md#Night finance internals`).
- Because the equality check compares the ledger cash account with `finance.cashCents`, posting a receivable does not disturb it.

## What is broken or missing

- Nothing; settlement and reconciliation share the same journal.

## Evidence

- Source-verified: `marketing-contracts.ts#settleDueCollections`; `finance-system.ts#createFinanceSystem`.
