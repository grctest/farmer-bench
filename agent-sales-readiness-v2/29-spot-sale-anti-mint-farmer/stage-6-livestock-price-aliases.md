# Stage 6 — Livestock price aliases

The suspected alias-mint seam is closed on the livestock sale path: `PRODUCT_PRICE_ARGS` is a hard rejection consumed by `sellLivestockProduct` before pricing. Other sale paths only list caller price keys as `ignoredArgs`, which is mint-safe but inconsistent signalling.

## What works

- `PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:133-142`) covers `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg` and `priceCentsPerKg`; its sole caller scans input keys at `:214-217` and returns `INVALID_SALE` with `field` and reason (`:218-227`). [[lat.md/tool-domains#Tool domains#Result codes]]
- Livestock product prices are derived from the catalog and state quality (`honeyQualityMultiplier` `:149-167`, `eggShellQualityMultiplier` `:169-187`, revenue at `:643-695`) rather than caller input.
- `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:91`) drives the spot rejection, and `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:63-70`) is reported in `ignoredArgs` at `:550-560` with catalog pricing at `:91-98,153-176`.
- Caller-declared quality inputs (`honeyGrade`, `buyerStanding`, etc.) are also ignored and reported (`registry-livestock-sales.ts:199-213`).

## What is broken or missing for an AI agent

- `sellFinishedGoodLot` silently ignores price keys instead of rejecting them, so an agent that sends a price gets `OK` with a different amount and only an `ignoredArgs` note. (F-06)
- Cull-stock paths similarly ignore `priceCentsPerHead`/`priceCentsPerKg` rather than rejecting. (F-06)
- The `sell_product` fallback schema does not expose price keys, so the denylist is defensive rather than the primary guard; agents may not learn the "never send a price" rule consistently. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## How to fix

1. Use one shared price-key denylist and one rejection envelope across `sell_spot`, `sell_product`, `sellLivestockProduct`, `sellFinishedGoodLot` and cull sales.
2. Apply the denylist as a generated-schema post-processor so price keys are never advertised.
3. Return `rejectionCode:'CALLER_PRICING_IGNORED'` and `acceptedArgs` consistently.

## Evidence

`registry-livestock-sales.ts:133-142,199-227,643-695`; `engine/markets.ts:91`; `tools/registry/markets.ts:63-70,550-560`; `markets-tool-sell-spot.ts:100,132-144`. Probe unavailable (EIO).
