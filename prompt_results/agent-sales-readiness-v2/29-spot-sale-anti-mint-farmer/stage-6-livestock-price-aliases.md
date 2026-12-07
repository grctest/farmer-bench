# Stage 6 - Livestock price aliases

Inspect `PRODUCT_PRICE_ARGS`; can a caller smuggle a price through a livestock sale alias and bypass the quote?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Price alias set | `PRODUCT_PRICE_ARGS` [[src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS]] (registry-livestock-sales.ts:181-190): `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg` | source-verified | Exists |
| Enforcement | registry-livestock-sales.ts:434-447: first matching key returns `INVALID_SALE` `{ field, reason: 'product price is catalog-controlled' }` | source-verified | Rejects |
| Direct-channel path | market-channels.ts:896-929 forwards input to `sellLivestockProduct`, which re-runs the same rejection | source-verified | Cannot bypass via channel |
| Catalog authority | `sellLivestockProduct` prices from catalog product base price and persisted quality (registry-livestock-sales.ts:401+) | source-verified | State-derived |

## Trace

A caller cannot smuggle a price through a livestock sale alias: the alias set covers the common spellings and the check runs before the product lookup or settlement. The direct-channel wrapper passes the caller input straight to the same function, so switching channel does not skip the gate.

## What is broken/missing

The rejection data (registry-livestock-sales.ts:441-446) has no `enablingTool`; an agent is told the price is catalog-controlled but not which read tool to use. Folded into finding S29-1.
