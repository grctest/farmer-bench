# Stage 4 — Sale tool

Question: is `sellFinishedGoodLot` exposed, reachable and posted to cash through the dispatcher?

## What works

- **source-verified** The public tool is `sell_product` (`src/farmbench/tools/registry/markets.ts:902`), registered in the markets grid; it calls the local `sellFinishedGoodLot` (`:923`).
- **source-verified** The sale consumes the finished lot through `sellSpotLot` and posts cash, then `recordBuyerSale` updates elevator standing (`markets.ts:240-270`).
- **source-verified** The result returns `product`, `lotId`, `quantity`, `priceCentsPerKg`, `revenueCents`, optional `grade` and `ignoredArgs` (`markets.ts:938-950`).
- **source-verified** Refusals are typed: `UNKNOWN_PRODUCT`, `INVALID_SALE`, `BUYER_SUSPENDED`, `CONTRACT_REVIEW_REQUIRED`, `INSUFFICIENT_INVENTORY`, `SALE_REQUIRES_LIEN_RELEASE`, `UNKNOWN_LOT`, `EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `RESIDUE_REJECTED`.

## What is broken

- **source-verified** `sellFinishedGoodLot` selects `state.inventory.find(candidate => candidate.productId === product && candidate.quantity > 0)` and then refuses if that lot has less than the requested quantity (`markets.ts:183-188`). It never skips an expired or short lot to reach a fresh full one, so an expired lot of the same product blocks selling a fresh lot.
- **source-verified** The lot search ignores `lotId`: the caller cannot name which finished lot to sell.

Fix: accept an optional `lotId`, and select the first non-expired lot with sufficient quantity (or aggregate).
