# 06 — Livestock price aliases

**Stage question:** inspect `PRODUCT_PRICE_ARGS`; can a caller smuggle a price
through a livestock sale alias and bypass the quote?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-anti-mint-loop.ts`, `--seed 1`)

## What works

`PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:211`)
is a 10-name set: `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`,
`pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`,
`pricePerHead`, `priceCentsPerHead`. `sellLivestockProduct`
(`:481`) finds the first matching key (`:529`) and returns `INVALID_SALE` with
`{field, reason: "product price is catalog-controlled"}` before any catalog
lookup or state change (`:532-539`).

The quote is not caller-influenced even when the price args are absent:
`livestockProductBaseQuoteCents` (`:228`) reads `product.base_price.amount_cents`
only, and the sale settles through `settledLotPriceCents` with that catalog
value.

Seed-1 `sell_product` probe (no herd held, so the clean call stops at
`INSUFFICIENT_INVENTORY` — proving the handler is reached):

| caller field | result | data |
|---|---|---|
| `priceCents: 999999` | `INVALID_SALE` | `field: "priceCents"`, `reason: "product price is catalog-controlled"` |
| `unitPriceCents: 999999` | `INVALID_SALE` | same |
| `priceCentsPerHead: 999999` | `INVALID_SALE` | same |
| `priceCentsPerKg: 999999` | `INVALID_SALE` | same |
| `pricePerHead: 999999` | `VALIDATION_ERROR` | `must NOT have additional properties` |
| no price | `INSUFFICIENT_INVENTORY` | `{productId: "beef-calf", quantity: 1, availableQuantity: 0}` |

## What is broken

### L-1 — the same alias family is NOT rejected on the crop `sell_spot` path (Medium)

`PRODUCT_PRICE_ARGS` correctly covers `unitPriceCents`, `priceCentsPerKg`,
`priceCentsPerHead`, `pricePerKg`, etc. for livestock, but the crop spot tool
rejects only `IGNORED_SALE_PRICE_ARGS`, which excludes `unitPriceCents`,
`priceCentsPerKg`, `priceCentsPerHead`, `priceCentsPerLb`, `priceCentsPerBu`.
Those are silently ignored there (see
[03-parameter-rejection.md](03-parameter-rejection.md)). The livestock path is
stronger than the grain path — the fix is to share one alias set.

### L-2 — `sell_product` with a finished-good id discards price args instead of rejecting (Low)

For `processed_*` products, `sell_product` (`markets.ts:1372`) routes to
`sellFinishedGoodLot`, which prices at `finishedGoodPriceCentsPerKg` (the engine
register) and lists the ignored args in `ignoredArgs`
(`markets.ts:1400`). The caller's price cannot move the quote because the
register price is passed as `priceIsStateDerived: true`, but the alias is
accepted rather than refused.

## Bottom line

No livestock sale alias lets a caller price reach settlement. `PRODUCT_PRICE_ARGS`
is enforced and the live probe returns `INVALID_SALE` for all covered aliases;
the residual defect is the narrower rejection set on the crop `sell_spot` path.

