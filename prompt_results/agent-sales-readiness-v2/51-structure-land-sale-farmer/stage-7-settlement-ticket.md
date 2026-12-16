# Stage 7 - Settlement ticket

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `structures.ts` sale result data (328-360), `leases.ts` sale result data (1287-1309), `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## What works

- Structure ticket: `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `gainCents`, `lossCents`, `ignoredArgs` - all from the engine.
- Land ticket: `salePriceCents`, `costBasisCents`, `capitalGainCents`, `closingCostsCents`, `netCashCents`, `mortgagePayoffCents`, `cashProceedsCents`, `termLoanIds`, `bookQuoteCents`, `revaluationApplied`, `priceSource: 'engine_quote'`, `basisSource: 'parcel_state'`, `ignoredArgs`, `callerPricing`.
- Both post through `postLedgerEntry`, which rejects an unbalanced entry, so the ticket and the cash movement cannot disagree.

## What is broken

- No receivable is created: both sales settle cash immediately; that is consistent with the tools' descriptions, so it is not a defect.
- The land ticket reports a non-negative `capitalGainCents` even when the sale is at a loss (stage 5), which can mislead an agent reading only the ticket.

## Fix

Report a signed `gainCents` and a `lossCents` on the land ticket.
