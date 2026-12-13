# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash: `sellSpotLot` posts the sale ledger and refreshes `finance.cashCents` from the ledger (`markets.ts:1093-1101`); friction and queue costs post on top (`markets-tool-sell-spot.ts:786-826`).
- Receivables: the same function supports `settlementAccount: 'receivables'` (`markets.ts:950, 1044-1047, 1053`), used by deferred outlets.
- NAV: the sold lot leaves inventory (`consumeInventoryQuantity`), so the inventory NAV bucket falls while cash rises; the difference is the sale gain/loss.
- Buyer standing: `recordBuyerSale` runs after the sale (`markets-tool-sell-spot.ts:783-784`), moving the farm's reputation with the destination that received the lot.
- Evidence: the sale response reports unit price, paid quantity, revenue, drying, shrink, friction and grade. The ledger entry is a durable audit trail.

## What works

The sale is a real settlement with durable cash, inventory, ledger and standing effects, priced from the engine quote. It is not cosmetic.

## What is broken or missing

- No runtime probe was executed, so no fixed-seed dollar figures are claimed. Source-level, the cash delta is exactly `grossRevenue - dryingFee - friction - queueCost` for the delivered quantity.
- The response does not publish a price provenance block (quote vs contract vs negotiation vs ticket) or the quote it settled from, so a reviewer cannot reconcile "cash rose by exactly the engine quote minus friction" from the response alone.
- `revenueCents` used for standing is gross, while the seller receives net.

## Agent impact

The agent can reconcile from the ledger but not from the tool response; price provenance must be inferred.

## Fix

Return `settlementPriceCentsPerUnit`, `quoteCentsPerUnit`, `priceSource: 'quote' | 'contract' | 'negotiation' | 'ticket' | 'engine-derived'`, and `netRevenueCents` in every sale response, and use net proceeds for standing.
