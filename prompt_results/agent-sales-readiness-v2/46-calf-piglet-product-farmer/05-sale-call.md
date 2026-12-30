# 05 — Sale call

## Scope

Call `sellLivestockProduct` through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.

## Source trace

- `sellLivestockProduct` is exported at `src/farmbench/tools/livestock/registry-livestock-sales.ts:481`.
- Two live dispatcher callers:
  - `sell_product` (order 52) in `src/farmbench/tools/registry/markets.ts:1372`, which calls `sellLivestockProduct` at line 1537 after residue testing.
  - `sell_direct` in `src/farmbench/tools/registry/market-channels.ts:499` (livestock products are only selectable where a catalog channel lists the product; no channel lists `beef-calf` or `piglet`).
- `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:217`) contains `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`, `priceCentsPerHead`, `priceCentsPerKg`. Any of them in the input returns `INVALID_SALE` with `reason: 'product price is catalog-controlled'` before the product is loaded.
- The authoritative quote is `livestockProductBaseQuoteCents(product)` (line 228) fed into `settledLotPriceCents`; no caller number reaches the price.

## Runtime evidence (`runtime-probed`, seed 1)

`probes/probe-sale-call.ts`:

- `sell_product { product: 'beef-calf', quantity: 2, priceCentsPerHead: 999999 }` → `INVALID_SALE { field: 'priceCentsPerHead', reason: 'product price is catalog-controlled' }`.
- `sell_product { product: 'beef-calf', quantity: 2, price: 1 }` → `INVALID_SALE { field: 'price', reason: 'product price is catalog-controlled' }`.
- A clean `sell_product { product: 'beef-calf', quantity: 2 }` at grade A returns `OK`, `priceCentsPerUnit: 150000`, `revenueCents: 300000` (catalog 150,000¢ × 2 head).
- A clean `sell_product { product: 'piglet', quantity: 5 }` returns `OK`, `priceCentsPerUnit: 5000`, `revenueCents: 25000`.

The public sale tool for young stock is `sell_product`; `sell_direct` cannot be used for these products because no catalog channel (`src/farmbench/catalog/data/markets/markets.json`) lists a livestock product. That is consistent with `lat.md/tool-plumbing.md`.

## Caller-supplied quality/attestation arguments

The handler also echoes ignoring `grade`, `qualityGrade`, `premium`, `buyerStanding`, `weight`, `weightKg`, `lotId`, `inventoryLotId` and the other keys in `ignoredCallerArgs` (lines 491-530). The `sell_product` route additionally echoes `head`/`headCount` as `ignoredArgs` for weaned lots (`sellLivestockProduct` reports them at line 1667) so an agent cannot believe it removed live head twice.

## Friction note

`sell_product` wraps the `sellLivestockProduct` result and posts `spotSaleFrictionCents` on top (`markets.ts:1545-1565`). On the full 6-head beef + 10-head piglet probe the gross revenue was 950,000¢ and the cash delta was 947,625¢ (2,375¢ friction). This friction is not mentioned in `lat.md/enterprise-economics.md#Chains and sale paths` for livestock products, and calling `sellLivestockProduct` directly (as a unit test might) does not apply it.

## What works

- The engine quote is authoritative; caller prices are rejected with a stable code and field name.
- `sell_product` accepts both `product` and its aliases (`productId`, `crop`, `product_id`).
- Quantity aliases `qty` / `quantity` both work, and short quantity returns `INSUFFICIENT_INVENTORY`.

## What is broken or missing for an AI agent

- **F-06 (Low): livestock sales through `sell_product` are silently reduced by a spot-sale friction that is not documented for livestock products**, so the agent's expected proceeds differ from the quote by ~0.25%.
- No `sell_product` preflight/quote tool exists for livestock products; the only quote the agent can see is the misquoted 1¢ `sales.saleableLots` entry (F-01).

## Fix

- Document the `spotSaleFrictionCents` step in `lat.md/enterprise-economics.md#Chains and sale paths` for livestock products (or zero it for catalog-priced livestock products).
- Publish a `get_product_quote` (or add a `quote: true` mode to `sell_product`) that returns the engine-derived `priceCentsPerUnit`, `productQualityMultiplier` and expected revenue before the sale.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **pass** — engine quote authoritative, caller price rejected.
