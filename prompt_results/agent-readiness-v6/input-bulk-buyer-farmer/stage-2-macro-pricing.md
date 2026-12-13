# Stage 2 - Macro pricing

Verify catalog base prices, commodity-index coupling, supplier tiers, and shocks produce one honest quote shared by reads and mutations.

Verdict: **Partially functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Catalog base | Base price and price index come from the catalog product row (`src/farmbench/engine/input-market.ts:119-143`; `market-input-quote.ts:88-108`). |
| Commodity coupling | `commodityReferenceMovePct` from the corn reference vs its profile base, then `macroAdjustedUnitPriceCents` applies `MACRO_COUPLING_BETAS` (`input-market.ts:45-66`, `:94-143`). |
| Energy coupling | **Dead**: `energyMovePct` defaults to 0 and every caller omits it (`input-market.ts:123-126`, `:1006`; `market-input-quote.ts:120-140`; `src/farmbench/engine/machinery.ts:1511-1522`). `macroCouplingReadout` even publishes `energyMovePct: 0` (`input-market.ts:69-86`). Diesel's energy beta is 0.6, so most of its intended macro response never happens (F-03). |
| Supplier tiers | `bulk_discounts` per supplier policy; the tier is chosen from the fillable quantity (`input-market.ts:660-670`; `market-input-quote.ts:171-180`). `chemical_dealer` and `fuel_terminal` now publish non-empty tiers (`src/farmbench/catalog/data/products/manifest.json`). |
| Shock multiplier | Same `supplyShockPriceMultiplier` in quote and order (`input-market.ts:726-760`; `market-input-quote.ts:114-125`). |
| Quote parity | Quote and order call the same helpers in the same order: shock -> macro -> standing -> tier. |
| Caller-forged price | No price argument is read; bulk and standing are state-derived. |

## Trace

- Quote: `shockQuoted = base x shock` -> `macroAdjusted(..., commodityMove, 0)` -> `x standingMultiplier` -> tier discount on the fillable quantity.
- Order: identical sequence inside `placeInputOrder` (`input-market.ts:726-816`).
- Delivery: `fuelDeliveryCostCents` uses the live diesel quote but floors it at the 120 c/L fallback (`src/farmbench/engine/fuel-pricing.ts:42-55`), so a macro dip below the fallback never lowers the delivered price (F-04).

## Defects

- **F-03 (Medium)**: energy leg never receives a move.
- **F-04 (Medium)**: delivered fuel price is floored at the fallback.
