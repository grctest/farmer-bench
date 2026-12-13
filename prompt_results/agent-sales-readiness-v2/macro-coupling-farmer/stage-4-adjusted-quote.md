# Stage 4 - Adjusted quote

Does `macroAdjustedUnitPriceCents` apply the beta to the real supplier quote?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Helper | `round(base * (1 + (commodityBeta*move + energyBeta*move)/100))`, floored at 1 cent | `src/farmbench/engine/input-market.ts:119-142` |
| Base quote on order path | supply-shock multiplier applied to catalog `base_price` first | `src/farmbench/engine/input-market.ts:751-758` |
| Macro after shock | macro quote wraps `shockQuotedCents` | `src/farmbench/engine/input-market.ts:770-774` |
| Supplier price shock | applied on top of the macro quote | `src/farmbench/engine/input-market.ts:775-796` |
| Supplier standing | multiplier applied last | `src/farmbench/engine/input-market.ts:797-802` |
| Read path | identical ordering in `inputMarketQuote` | `src/farmbench/tools/registry/market-input-quote.ts:82-133` |
| Unknown index | passes through unchanged | `src/farmbench/engine/input-market.ts:129-131` |

## Trace

The composition is single-authority and consistent between the read board and
the order path: catalog base -> supply shock -> macro -> seeded supplier shock
-> standing -> bulk discount. Unit tests pin the arithmetic
(`tests/unit/engine/input-macro-stockout.test.ts`) and the honesty test
reconstructs the displayed quote from the published terms and asserts the order
path settles the same number (`tests/unit/engine/enh-input-market-honesty.test.ts`
"the displayed quote is exactly supplierQuotedUnitPriceCents").

## What works

- The beta is applied to the real supplier quote, not a parallel number.
- Non-finite moves throw; the result is floored at 1 cent.

## What is broken

- Only the commodity argument is ever supplied (see stage 2), so the energy
  share of the formula is structurally zero regardless of the product.

## Fix

Pass a real `energyMovePct` at every call site; add a regression that
`macroAdjustedUnitPriceCents(1000, 'diesel', 0, 10) > macroAdjustedUnitPriceCents(1000, 'diesel', 0, 0)`.

## Evidence class

source-verified.
