# Stage 5 - Sale call

Question: call `sellLivestockProduct` through the dispatcher; is the engine-derived quote authoritative and a caller-supplied price rejected?

## What works

- Exposure: `sell_product` is registered in `src/farmbench/tools/registry/markets.ts:900-905` and invokes `sellLivestockProduct` (import at markets.ts:123, call at markets.ts:1047-1051). `src/farmbench/tools/registry/market-channels.ts` also imports it (93-94) for the market-channel path.
- **Caller price is hard-rejected**: any key in `PRODUCT_PRICE_ARGS` (`price`, `priceCents`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`, `pricePerHead`, ...) returns `INVALID_SALE` with `reason: 'product price is catalog-controlled'` before any state change (`registry-livestock-sales.ts:191-202`, `519-531`).
- The payable price is engine-derived: catalog `base_price` -> `settledLotPriceCents` with the persisted lot grade -> welfare/certification/honey-standing/egg-housing post-stages (`registry-livestock-sales.ts:647-711`, `1290-1310`).
- Quality and standing attestations (`grade`, `scc`, `honeyGrade`, `buyerStanding`, `tankTempC`, `premium`, ...) are ignored and echoed in `ignoredCallerArgs` (`registry-livestock-sales.ts:484-517`).
- Quantity is checked against real lot stock (`availableQuantity`, 632-646) and the sale consumes exactly the requested lots (1310-1345).

## What is broken or missing

- For a weaned lot that already carries `headAlreadyRemoved`/`weanedPremiumCents`, a caller-supplied `head`/`headCount` is accepted but ignored, echoed only as `ignoredArgs` (`registry-livestock-sales.ts:1384-1391`). See FB-46-03.

## Fix

Return a typed warning (or reject) when `head` is supplied for a lot whose head was already removed at processing.
