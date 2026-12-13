# Stage 7 - Settlement ticket

Question: confirm cash/receivable posting and the engine-derived quote; a caller-supplied price must be rejected.

## What works

- `sell_land`: engine quote (`parcelSaleQuoteCents` -> `revaluedLandQuoteCents`), cash posted from the ledger balance after the balanced entry (`cash`/`professional_fees`/`term_loan`/`land`/`other_income`), caller price and basis keys ignored and reported (`src/farmbench/tools/registry/leases.ts:1104-1112,1220-1300`).
- `sell_structure`: engine quote (`structureSaleGrossCents`), balanced `cash`/`structures`/`other_income`/`losses` entry, caller price/transport keys ignored and reported (`src/farmbench/tools/registry/structures.ts:231-300`).
- Both update `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`, so the posted ledger is the authority.

## What is broken or missing

- Neither tool hard-rejects a caller price; both echo `ignoredArgs`. The land tool at least labels `callerPricing.status: 'ignored'`; the structure tool only lists keys.
- `sell_structure`'s gain/loss is measured against the quote, not the recorded basis (FB-51-02).

## Fix

Return a typed warning when price-like keys are supplied (consistent across outlets), and fix FB-51-02.
