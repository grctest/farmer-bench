# Stage 7 — Settlement — limit-order-price-provenance farmer

**Status: WORKS — fills post real cash or a refusal with an enabling tool.**

## What works
- On a crossing close, `settleLimitOrdersNight` calls `sellSpotLot(..., quoteCents, ..., 'Limit order fill: ...', 'cash')`, which posts cash through the normal sale ledger path, then calls `recordBuyerSale(next,'elevator',sold.revenueCents)` for standing. (**source-verified**)
- Blocked orders emit `NOTICE-LIMIT-REJECTED` with a specific `enablingTool` (e.g. `release_lien`, `manage_storage:action=dry_batch`, `sell_direct`) and are removed; unfilled due orders emit `LIMIT_ORDER_EXPIRED`. (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md#Elevator and freight` (lien, grade, moisture gates share sale rules). (**source-verified**)

## Broken / missing
- The cash amount inherits the raw-close price issue (stage 3): no grade discount or buyer-standing adjustment is applied to a limit fill. (**source-verified**)

## Fix
- Pass `spotQuoteForLot`'s `priceCentsPerUnit` into `sellSpotLot` so a fill posts the same cash a same-day `sell_spot` would.

## Evidence
- `engine/market-system.ts#settleLimitOrdersNight` fill branch at `:1346-1376`; `engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`.
