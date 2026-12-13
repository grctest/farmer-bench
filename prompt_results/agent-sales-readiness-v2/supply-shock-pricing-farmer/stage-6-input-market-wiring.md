# Stage 6 - Input-market wiring

Question: do `SUPPLIER_PRICE_SHOCK_PROBABILITY` and `SUPPLIER_PRICE_SHOCK_PCT` actually fire on the supplier quote path?

## Verdict

Fully functional for the suppliers whose policy enables it, with a coverage limitation: only the fuel terminal is flagged today.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Probability | `input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY` = 0.2 (line 86) | source-verified | Pass |
| Size | `#SUPPLIER_PRICE_SHOCK_PCT` = 25 (line 89) | source-verified | Pass |
| Fires on order path | `input-market.ts:780-795`: seeded draw on `markets` stream, then `supplierQuotedUnitPriceCents(..., 25)` | source-verified | Pass |
| Fires on quote path | `market-input-quote.ts:110-131` uses the same coordinate and constants | source-verified | Pass |
| Seeded per supplier/year/day | Coordinate `supplier_price_shock:<year>:<supplier>` | source-verified | Pass |
| Requires catalog flag | `supplier.price_shock_events === true` (`input-market.ts:779`) | source-verified | Pass |
| Which suppliers are flagged | `catalog/data/products/manifest.json`: only `fuel_terminal` is `true`; the rest are `null` | source-verified | **Gap - SS-5** |
| Caller cannot force it | Draw is engine-seeded; no tool argument | source-verified | Pass |

## Trace

If the resolved supplier policy sets `price_shock_events`, the engine draws once per supplier/year/day on the `markets` stream; below 0.2 it marks the quote as shocked and applies +25%. The read quote and the order use the same coordinate, so the agent sees the same seeded outcome it will pay. Today only the fuel terminal opts in, so a fertilizer purchase can be moved by catalog supply shocks but never by the supplier's own price shock.

## Findings

- **SS-5 (Low)** - supplier price-shock coverage is fuel-only. See [findings-and-fixes.md](./findings-and-fixes.md#ss-5).
