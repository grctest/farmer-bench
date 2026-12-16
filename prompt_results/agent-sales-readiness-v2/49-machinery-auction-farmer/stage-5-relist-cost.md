# Stage 5 - Relist cost

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS` (1813), `src/farmbench/tools/registry/machinery-auction.ts#relist_machine_auction` (358-517), `src/farmbench/engine/quote.ts#equipmentDealerQuote` relist fee.

## What works

- The reserve failure itself posts nothing; the fee is charged on the explicit relist, exactly as the tool description and `lat.md` say.
- `relist_machine_auction` requires `status === 'not_sold'`, checks machine existence, lease status, `MACHINE_IN_USE` and the lien guard, then posts `7,500c` (or the dealer quote's `relistFeeCents`) once: `feeAlreadyPaid = (listing.relistCostCents ?? 0) > 0` guards a second charge (`machinery-auction.ts:461-495`). Insufficient cash returns `INSUFFICIENT_CASH` with `borrow_operating_line` as the enabling tool.
- The fee is a real ledger movement: debit `contractor_expense`, credit `cash` (`machinery-auction.ts:476-493`).

## What is broken

- The fee posts to `contractor_expense`, an unrelated account, rather than a marketing/auction-fee expense; reports attribute it to contractor work.
- The relist reopens the listing with `status: 'relisted'` but no auction day; it can be settled immediately (see stage 7).

## Fix

Post the fee to a dedicated `auction_fees` (or existing marketing) account and stamp `relistedDay`; require at least one simulated day before settlement.
