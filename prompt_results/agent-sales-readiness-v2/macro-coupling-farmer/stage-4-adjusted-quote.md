# Stage 4 - Adjusted quote

Does `macroAdjustedUnitPriceCents` apply the beta to the real supplier quote?

**Verdict: Fully functional (commodity leg) / Partially functional (energy leg).**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Helper | `base * (1 + (bCom*com + bEne*ene)/100)`, floor 1 | `src/farmbench/engine/input-market.ts:119-142` |
| Unknown index | passes through unchanged | `input-market.ts:129-131` |
| Range guard | rejects non-finite moves and unsafe result | `input-market.ts:125-140` |
| Purchase path | applied after shock quote | `input-market.ts:756-774` |
| Quote tool | applied after shock quote | `src/farmbench/tools/registry/market-input-quote.ts:90-97` |
| Machinery fuel | applied after shock quote | `src/farmbench/engine/machinery.ts:1341-1359` |
| Supplier shock after | `supplierQuotedUnitPriceCents` then applied | `input-market.ts:779-796` |

## Trace

The base price is first multiplied by active supply shocks, then macro-adjusted,
then (if the seeded draw fires) supplier-shock-adjusted, then multiplied by the
standing factor. The commodity term is real; the energy term receives 0.

## What works

- The beta is applied to the actual quote, not a label, and the result reaches
  the ledger.
- Unknown indices are safe no-ops.

## What is broken

- Energy term inert (see MC-1).
- Because the macro adjustment is folded into the unit price *before* the
  supplier-shock quoter is called with `priceIndexPct = 100`, the supplier
  shock is correctly a pure 25% on top; no double-count. But the commodity move
  is recomputed only from corn, so a feed order and a fertilizer order see the
  same move (see MC-3).

## Fix

Thread an energy reference and a per-index commodity reference through the
helper; add a unit test asserting `macroAdjustedUnitPriceCents(base,'diesel',0,10)`
differs from `(...,0,0)`.

## Evidence class

source-verified.
