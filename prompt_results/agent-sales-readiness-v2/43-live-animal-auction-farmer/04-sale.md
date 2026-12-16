# Stage 4 — Sale

Question: does `auctionSale` resolve a winner and apply commission, shrink and yardage to cash?

## What works

- **source-verified** `auctionSale` (`src/farmbench/engine/livestock-processing.ts:678`) validates head/reserve/commission/shrink/transport/yardage, returns `NO_BIDS` for an empty ladder, sorts bids by price then bidder id, and refuses when the winning bid is below reserve with `RESERVE_NOT_MET` (`:708-760`).
- **source-verified** On a sale it prices the settlement through `cullSettlementCents({gross, head, commissionBps, yardageCentsPerHead, shrinkPct, payoutMultiplier})` (`:760-775`), which reports commission, yardage, fee, shrink and spread separately.
- **source-verified** The tool posts `cash` debit / `livestock_sales` credit for `netCents` and records the book-value removal (`registry-livestock-depth.ts:465-490`).
- **source-verified** Caller `bidSpreadFraction`, `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead` and `shrinkPct` are echoed as ignored (`:390-400`).

## What is broken

- **source-verified** The winning bidder is a synthetic id; no buyer standing or reputation is updated, so the auction is counterparty-free even though it reports a buyer.
- **source-verified** The auction does not consume processor slot capacity or record a delivery; it is a pure cash sale.

Fix: bind auction buyers to the counterparty registry and update standing on a settled sale.
