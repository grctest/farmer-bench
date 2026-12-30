# Stage 4 — Adjusted quote over the real supplier quote

## Operational question

Does `macroAdjustedUnitPriceCents` apply the beta to the real supplier quote?

## What the code does

`src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` takes
`(baseUnitPriceCents, priceIndexId, commodityMovePct, energyMovePct = 0)` and
returns `round(base * (1 + (betaCommodity * commodityMove + betaEnergy *
energyMove) / 100))`, floored at 1 cent. Null/unknown indices pass through.

The live composition is identical on both read and order paths:

1. catalog `base_price.amount_cents`
2. × active supply-shock multiplier (`supplyShockPriceMultiplier`)
3. → `macroAdjustedUnitPriceCents(index, commodityMove)` (`energyMovePct = 0`)
4. → seeded supplier price shock (`supplierQuotedUnitPriceCents`, +25% when
   the `markets` draw fires)
5. × `supplierStandingPriceMultiplier`
6. bulk discount tier for the available/ordered quantity

- Read path: `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`
- Order path: `src/farmbench/engine/input-market.ts#placeInputOrder`
- Fuel path: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`

## Runtime-probed evidence (seed 1, day-5 close)

`probes/probe-macro-quote-order.seed1.out` (after five dispatcher day advances;
corn 475, base 460, move 3.26%):

| Product | Base | Quote | Order `unitPriceCents` | Ledger cash debit | Inventory booked |
|---|---|---|---|---|---|
| `fertilizer-n` | 55 | 56 | 56 | 45,360 (900 lb × 56 − 10% bulk) | 45,360 / 900 lb |
| `diesel` | 120 | 150 | 150 | 67,650 (451 L, price-shock fired) | 67,650 / 451 L |
| `herbicide-broadleaf` | 1850 | 1862 | — | — | — |

- `56 = round(55 * (1 + 0.35 * 3.26 / 100))`.
- The read tool's `unitPriceCents` and the order tool's `unitPriceCents` match
  exactly (56), and the cash delta `-113,010` equals the sum of the two order
  `costCents` (`45,360 + 67,650`).
- The diesel quote also demonstrates the other price layers: 120 × 1.0033 = 120,
  then the seeded `fuel_terminal` price shock (+25%) → 150. The macro leg
  alone was 0.39c and rounded away, which is exactly why the dead energy leg
  matters for diesel.
- The delivered fertilizer lot was booked at 45,360 cents (the actual debited
  cost, not the un-discounted gross).

`probes/probe-macro-season-series.seed1.out` (365 seeded closes, derived):
fertilizer 52–57 (base 55), diesel 118–121 (base 120), chemical 1793–1893
(base 1850). The pass-through is visible but bounded; the spring rally
(day 117, +11.74%) and autumn selloff (day 230, −15.43%) bracket the range.

## What works

- One authority (`macroAdjustedUnitPriceCents`) is shared by the quote, the
  order and the work-order diesel quote; the displayed quote and the settled
  quote cannot drift.
- The quote publishes `priceIndexId`, `commodityMovePct`, `betaCommodity`,
  `betaEnergy`, `energyMovePct`, `priceMultiplier`, `priceShockApplied`,
  `supplierStandingPriceMultiplier` and `discountCents`, so the agent can
  reconstruct the price.
- `tests/unit/engine/enh-input-market-honesty.test.ts` rebuilds the quote from
  the published readout and asserts `quote.unitPriceCents === authorityCents`
  and that `order_input` settles the same number.
- `macroAdjustedUnitPriceCents` floors at 1 cent and rejects non-finite
  moves; the quote cannot go negative or `NaN`.

## What is broken or missing

1. **The energy term is inert.** `macroAdjustedUnitPriceCents` supports
   `energyMovePct`, but no live caller supplies it, so the “adjusted quote” is
   really commodity-only. See [02-beta-table.md](02-beta-table.md).
2. **Compound rounding hides small moves on low-unit products.** Diesel at
   120c/L only moves 0–1 cent for a ±15% corn move (commodity beta 0.1), so
   an agent cannot observe the macro leg on diesel even when it is live; the
   energy leg would be the observable one.
3. **Order-path bulk discount depends on the fulfilled quantity** (900 of
   1,000 lb due to 90% supplier availability) while the read quote displays the
   discount for the maximum *available* quantity. The readout is documented
   (“Bulk discount is shown for the maximum available quantity because the
   read tool does not request a purchase quantity”), but a macro-aware agent
   planning an order has to re-derive the tier from its intended quantity.

## How to fix

- Wire the energy move (or zero the energy beta) as in stage 2.
- Optionally let `get_input_market` accept a `quantity` preview argument and
  compute the bulk tier the order would actually reach; this is useful for
  the macro-coupled buy/sell decision.

## Evidence

- `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents`
- `src/farmbench/engine/input-market.ts#placeInputOrder`
- `src/farmbench/engine/input-market.ts#supplierQuotedUnitPriceCents`
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`
- `tests/unit/engine/input-macro-stockout.test.ts`
- `tests/unit/engine/enh-input-market-honesty.test.ts`
- `probes/probe-macro-quote-order.seed1.ts` / `.out`
- `probes/probe-macro-season-series.seed1.ts` / `.out`
- `lat.md/marketing-channels.md` — Input market quote derivation

