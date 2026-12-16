# Stage 6 — Input-market wiring

**Question:** do `SUPPLIER_PRICE_SHOCK_PROBABILITY` and `SUPPLIER_PRICE_SHOCK_PCT`
actually fire on the supplier quote path?

## What the source shows

- `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2`
  and `#SUPPLIER_PRICE_SHOCK_PCT = 25` (both provisional literals).
- In `placeInputOrder`, when `supplier.price_shock_events === true` and a seed is
  supplied, it draws
  `uniform(seed, 'markets', day, 'supplier_price_shock:<year>:<supplier>', 0)`
  and, below 0.2, re-quotes through `supplierQuotedUnitPriceCents(..., 100, true,
  25)` setting `priceShockApplied = true`.
- The read path `inputMarketQuote` performs the same seeded draws so an agent's
  quote anticipates the order, and the result publishes `priceShockApplied` /
  `strikeExpected`.

## Verdict

**Works.** The shock is seeded, applied once per supplier/day coordinate, and
disclosed on both read and order. The 20%/25% magnitudes are provisional
literals without a calibration band (see findings).

## Evidence

Source-verified: `engine/input-market.ts` (`SUPPLIER_PRICE_SHOCK_PROBABILITY`,
`SUPPLIER_PRICE_SHOCK_PCT`, `placeInputOrder`); `tools/registry/market-input-quote.ts#inputMarketQuote`.
