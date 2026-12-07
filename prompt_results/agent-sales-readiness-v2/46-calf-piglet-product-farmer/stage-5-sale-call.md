# Stage 5 — Sale call

Call `sellLivestockProduct` through the dispatcher; confirm the engine quote is authoritative and a caller price is rejected.

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Handler | `registry-livestock-sales.ts#sellLivestockProduct` (401-1490) | source-verified | Works |
| Dispatcher route | `markets.ts` (984-986), `market-channels.ts` (924) | source-verified | Works |
| Caller price rejected | 435-447 (`PRODUCT_PRICE_ARGS` → `INVALID_SALE`) | source-verified | Works |
| Engine price | 1102-1109 | source-verified | Works |

## Trace

Any of `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg` causes an immediate `INVALID_SALE` before pricing. Revenue is computed from the catalog base price and engine multipliers.

## Agent view

- **Works:** the engine quote is authoritative and caller prices are rejected (stricter than the live-head path, see prompt 45 F45-1).
- **Broken:** nothing.
- **Fix:** none.
