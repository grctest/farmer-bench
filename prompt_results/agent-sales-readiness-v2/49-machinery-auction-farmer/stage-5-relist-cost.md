# Stage 5 - Relist cost

Question: `AUCTION_RELIST_COST_CENTS` - is the fee charged on a failed reserve, and is the relist tool reachable?

## What works

- `AUCTION_RELIST_COST_CENTS = 7_500` is published in `src/farmbench/engine/machinery.ts:1904`.
- `relist_machine_auction` is a registered tool in `auctionToolEntries` (`src/farmbench/tools/registry/machinery-auction.ts:333-340`). It requires a `not_sold` listing (`AUCTION_STATE` otherwise), a live machine, no lease, no live work-order binding and no lien (`machinery-auction.ts:355-410`).
- The fee is charged once per listing: `feeAlreadyPaid = (listing.relistCostCents ?? 0) > 0`, and on the first relist it posts `contractor_expense` debit / `cash` credit for `dealerRelistFeeCents ?? AUCTION_RELIST_COST_CENTS` (`machinery-auction.ts:418-460`). The listing accumulates `relistCostCents` and becomes `relisted` with an optional new reserve.
- A clean first auction never charges it: the fee lives only in the relist tool, not in settlement (the tool description states this).
- Insufficient cash is refused with `INSUFFICIENT_CASH` and `enablingTool: borrow_operating_line` before any posting (`machinery-auction.ts:430-445`).

## What is broken or missing

- No defect found: the fee is charged exactly on the failed-reserve -> relist path, once, and the relist is reachable.
- Minor: `dealerQuote.relistFeeCents` can override the published constant, and the response reports both `relistFeeCents` (charged) and `relistCostCents` (cumulative), which is clear but could confuse an agent expecting the published 7,500.

## Fix

No code fix. Optionally include `publishedRelistFeeCents: AUCTION_RELIST_COST_CENTS` in the payload for comparison.
