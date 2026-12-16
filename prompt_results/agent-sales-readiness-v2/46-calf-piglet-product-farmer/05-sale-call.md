# Stage 5 — Sale call

Question: call `sellLivestockProduct` through the dispatcher; confirm the engine-derived quote is
authoritative and a caller-supplied price is rejected.

## What works

- **source-verified** `sellLivestockProduct` is reachable through the `sell_product` tool and the direct-channel tool; it resolves the catalog product and refuses a non-livestock category (`registry-livestock-sales.ts:516-531`).
- **source-verified** Caller price keys are rejected outright: any key in `PRODUCT_PRICE_ARGS` returns `INVALID_SALE` with `reason: 'product price is catalog-controlled'` before any mutation (`:501-515`).
- **source-verified** The base quote is the catalog `base_price` (`:208-212`), and the settled price comes from `settledLotPriceCents` with the persisted lot (`:1210-1235`).
- **source-verified** A caller grade may only lower the honey grade (`:230`), and other caller stage args are echoed.

## What is missing for an agent

- **source-verified** A `head` argument is only accepted for the matching cull product (`:1340-1360`), so selling a piglet product with `head` is refused with an enabling tool - correct but surprising.
- **source-verified** The product id must be exact; there is no alias resolution from common names.

Fix: resolve catalog aliases and document the head rule in the tool description.
