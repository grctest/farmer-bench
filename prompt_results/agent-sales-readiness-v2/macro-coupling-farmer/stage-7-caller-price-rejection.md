# Stage 7 - Caller-price rejection

Is a caller-supplied macro-adjusted price rejected in favour of the engine
quote?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| `order_input` | no caller unit-price field; engine computes | `src/farmbench/tools/registry/inputs.ts:395-418` |
| `placeInputOrder` | unit price derived internally | `src/farmbench/engine/input-market.ts:751-802` |
| Ignored caller args | disclosed in `ignoredArgs` | `input-market.ts:681-682`, `:1020` |
| Sale side | `spotQuoteForLot` authoritative, caller capped | `src/farmbench/engine/markets.ts:763-814` |
| Negotiated sale | caller price ignored | `src/farmbench/tools/registry/advanced-systems.ts:563-687` |

## Trace

The only caller-controlled price-like inputs are quantities and optional stock
hints. `placeInputOrder` ignores `supplierStockUnits` (reports it) and derives
the macro-adjusted unit price itself. A caller cannot inject `commodityMovePct`
or `energyMovePct`.

## What works

- No forged macro move or price can reach cash.
- Ignored fields are disclosed.

## What is broken

- Nothing material.

## Evidence class

source-verified.
