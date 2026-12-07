# Stage 6 - Live wiring

Is the input-market quote path actually called during the season, not just an
exported helper?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Purchase path | `placeInputOrder` -> `macroAdjustedUnitPriceCents` | `src/farmbench/engine/input-market.ts:770-774` |
| Purchase tool | `order_input` -> `placeInputOrder` | `src/farmbench/tools/registry/inputs.ts:158-164`, `:395-418` |
| Quote tool | `get_input_market` -> `inputMarketQuote` | `src/farmbench/tools/registry/markets.ts:1881-1913` |
| Fuel path | machinery fuel price -> macro helper | `src/farmbench/engine/machinery.ts:1348-1359` |
| Tool registration | markets/inputs entries in registry | `src/farmbench/tools/registry.ts:165` |
| Supplier shock quoter | also live | `input-market.ts:779-796` |

## Trace

The helper is called at three distinct live seams: ordering inputs, reading the
input market, and pricing diesel consumed by machinery. The `order_input` tool
is a registered dispatcher route and posts the resulting cost to the ledger.

## What works

- Not an orphan helper: real callers on the write and read paths.
- The same derivation is shared by quote and order, so the read cannot disagree
  with settlement.

## What is missing

- None on wiring; the defect is the zero energy argument, not a missing caller.

## Fix

Pass the energy reference at these three call sites (see MC-1).

## Evidence class

source-verified.
