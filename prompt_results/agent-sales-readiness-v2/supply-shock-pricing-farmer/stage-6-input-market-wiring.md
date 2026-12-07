# Stage 6 - Input-market wiring

Do `SUPPLIER_PRICE_SHOCK_PROBABILITY` and `SUPPLIER_PRICE_SHOCK_PCT` actually fire
on the supplier quote path?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Probability | `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` | `src/farmbench/engine/input-market.ts:86` |
| Size | `SUPPLIER_PRICE_SHOCK_PCT = 25` | `input-market.ts:89` |
| Strike probability | `SUPPLIER_STRIKE_PROBABILITY = 0.15` | `input-market.ts:92` |
| Order path caller | seeded draw on `markets` stream, per year/day/supplier | `input-market.ts:779-796` |
| Quote path caller | same draw | `src/farmbench/tools/registry/market-input-quote.ts:110-131` |
| Policy gate | `supplier.price_shock_events === true` | `input-market.ts:779` |
| Catalog | `fuel_terminal` sets `price_shock_events: true` | `src/farmbench/catalog/data/products/manifest.json:100-108` |
| Quoter | `supplierQuotedUnitPriceCents` | `input-market.ts:209-231` |

## Trace

On `order_input`, `placeInputOrder` computes the shock-adjusted macro quote, then
if the supplier policy flags price-shock events and a seed is available, draws
`uniform(seed,'markets',day,'supplier_price_shock:year:supplier')`. A draw below
0.2 re-quotes upward by 25% via `supplierQuotedUnitPriceCents`. The read tool
reports `priceShockApplied`, matching the order path.

## What works

- Real seeded wiring on both the read and write paths.
- Fuel is the flagged supplier, matching the fuel-shock persona.
- Supplier standing multiplier is applied after the shock.

## What is missing

- Only `fuel_terminal` has `price_shock_events: true`; fertilizer/chemical
  suppliers are `null`, so the "fertilizer re-quote" half of the persona relies
  on catalog supply shocks, not supplier shocks. Low (coverage note).

## Fix

If fertilizer supplier shocks are intended, set `price_shock_events` on the
fertilizer supplier policy.

## Evidence class

source-verified; draw outcome at seed 42 not re-probed.
