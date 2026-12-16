# Findings and fixes — live animal auction

Verdict **READY-WITH-GAPS**: a sold lot settles real cash with the full fee stack, but a passed-in lot records no loss.

## F1 [Medium] Reserve failure records no loss

- **Where:** `src/farmbench/tools/livestock/registry-livestock-depth.ts:433-437`
  (`AUCTION_UNSOLD`, unchanged state); `src/farmbench/engine/livestock-processing.ts:724-750`.
- **Why:** no yardage, commission, transport, shrink or standing is charged for an unsold pen, and no marker is persisted. The prompt requires a real unsold loss.
- **Fix:** charge the ring's yardage/transport, persist a pass-in marker with standing consequences, and return an enabling tool.
- **Evidence:** source-verified.

## F2 [Low] The named bid helper is only a preview

- **Where:** `src/farmbench/engine/livestock-processing.ts#auctionBidsFromPrice` (`:1180-1187`);
  live path `#auctionBidsForState` (`:1190-1205`).
- **Why:** the auction uses the standing-derived spread, not the fixed 16% spread of the helper; docs can mislead.
- **Fix:** point the quote preview at `auctionBidsForState`.
- **Evidence:** source-verified.

## F3 [Low] Reserve fraction is a tool-registry local

- **Where:** `src/farmbench/tools/livestock/registry-livestock-depth.ts:89`.
- **Why:** a settlement-shaping constant outside the engine/catalog surface, invisible to quote tools and not invariant-checked.
- **Fix:** move it to the engine beside the other auction constants.
- **Evidence:** source-verified.

## F4 [Low] Auction buyer is synthetic; no standing update

- **Where:** `src/farmbench/engine/livestock-processing.ts:1165-1175`
  (`buyer-a/b/c`); sale posting `registry-livestock-depth.ts:465-500`.
- **Why:** the winning buyer id is not a counterparty, so `recordBuyerSale` is not called and the ring has no reputation consequence.
- **Fix:** bind bidders to counterparty records and update standing.
- **Evidence:** source-verified.

## F5 [Low] Caller can raise the commission via `premiumChannel`

- **Where:** `registry-livestock-depth.ts:389-397`; `livestock-processing.ts:540-560`.
- **Why:** a caller boolean increases fees (it cannot decrease them below the loyalty floor), but it is still caller influence on fees.
- **Fix:** derive the premium channel from the lot/buyer.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `manage_livestock action=auction` is routed, gated by herd sale gates, and settles a real sale.
- **source-verified** `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_RESERVE_FRACTION` are consumed.
- **source-verified** `auctionSale` applies commission, shrink, yardage and transport to the net, and the winner is the best bid above reserve.
- **source-verified** Caller bid-spread, reserve, commission, yardage and shrink arguments are ignored.
- **source-verified** A sale removes head and book value and posts balanced cash/livestock-sales entries.
