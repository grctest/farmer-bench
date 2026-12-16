# Stage 7 — Settlement ticket

Question: trace the cash or receivable posting and the herd-state mutation when the cull leaves the farm.

## What works

- **source-verified** The sale removes head and book value via `removeHeadAndValue` (status `sold`), appends a herd sale movement with premises and animal ids, and writes the remaining herd back (`registry-livestock.ts:2918-2950`).
- **source-verified** Transport mortality is removed as `dead` with a death movement (`:2950-2985`).
- **source-verified** The ledger posts `cash` debit / `livestock_sales` credit for net revenue plus book-value entries and mortality write-off (`:2960-2985`), then cash is refreshed from the ledger.
- **source-verified** `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)` updates buyer standing (`:2985-3000`).
- **source-verified** If mortality occurs, a `dispose` care task is recorded (`:3000-3010`).

## What is missing

- **source-verified** Settlement is cash only (no receivable/contract option) in this path.
- **source-verified** The commission uses the auction fee schedule based on the buyer's standing band, but the result does not post yardage (the fee schedule includes it, the sale only uses commission) — inconsistent with the auction tool.

Fix: reconcile the fee legs between the auction and live-head sale (apply yardage or document its absence).
