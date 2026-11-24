# Stage 6 — Settlement (v4)

**Intended behavior (lat.md).** Cash postings net of fees must balance the ledger, and processor receivables must collect on their due day (`lat.md/finance.md`).

**Works now.** `auctionSale` posts `result.netCents` to cash with a balanced livestock-sales credit (`src/farmbench/tools/livestock/registry-livestock-depth.ts:390-411`). `send_to_processing` books a balanced receivable with `pickupDay`/`dueDay` and settles it on the due day through `settleDueProcessing` (`src/farmbench/engine/market-system.ts:601-621`); the seed-1 probe recorded `scheduledId: "PROC-0-1-1"`, `dueDay: 15`, payout 748,462 c plus a separate 776 c spent-hen payout. `sell_product` rejects caller price arguments.

**Broken / missing.** The receivable is a 14-day delay with no priced early-settlement option, and no observation surfaces outstanding receivables with `dueDay` (PA-6). Fee amounts are visible only in the auction result's `appliedFees`, not in a pre-sale preview.

**Exact fix.** Add an `outstandingReceivables` view to `Observation.outlets` and an optional priced early-settlement action.
