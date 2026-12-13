# Stage 6 - Live wiring

Is the input-market quote path actually called during the season, not just an
exported helper?

**Verdict: Functional - three live caller chains.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Order path | `placeInputOrder` computes the macro quote | `src/farmbench/engine/input-market.ts:759-774` |
| Order tool | `order_input` -> `placeInputOrder` | `src/farmbench/tools/registry/inputs.ts:158-164`, `:395` |
| Read path | `get_input_market` -> `inputMarketQuote` | `src/farmbench/tools/registry/markets.ts:1993-2053`, `:2020-2029` |
| Diesel quote | `dieselQuoteCentsPerL` applies macro coupling | `src/farmbench/engine/machinery.ts:1492-1523` |
| Diesel callers | observation fuel quote; work-order cost posting; TMR mixing; yard refuel | `src/farmbench/engine/observe.ts:248`, `src/farmbench/engine/scheduler/index.ts:2061`, `src/farmbench/tools/registry/inputs.ts:979`, `src/farmbench/tools/registry/machinery-logistics.ts:877` |
| Evening close | market steps each evening and records the close | `src/farmbench/engine/markets.ts:574-647`, `src/farmbench/engine/market-system.ts:510-522` |

## Trace

Each helper the docs name has a live caller:

- `macroAdjustedUnitPriceCents`: `placeInputOrder` (`:770`), `inputMarketQuote`
  (`market-input-quote.ts:91`), `dieselQuoteCentsPerL` (`machinery.ts:1518`).
- `commodityReferenceMovePct`: the same three call sites.
- `macroCouplingReadout`: `placeInputOrder` result data (`:1006`) and the
  read board (`market-input-quote.ts:198`).
- `dieselQuoteCentsPerL`: four tool/system callers (above).

`stepMarketPrices` runs from the market system each evening tick, so the corn
close the move reads is advanced during a real season, not a static fixture.

## What works

- No published coupling helper is orphaned.
- Both the mutation path and the read path use the same formula.

## What is broken

- The wiring is complete but the energy argument is never passed (stage 2).
- No tool pairs the coupled input cost with a commodity close into a margin
  decision; the agent must join the two boards itself.

## Fix

Add the missing energy argument and, optionally, a `get_margin_board` read
that joins close, coupled input cost and breakeven.

## Evidence class

source-verified.
