# Stage 6 - Live wiring

**Question:** is the input-market quote path actually called during the
season, not just an exported helper?

## The loop

During the year the persona orders inputs (`order_input`), reads the board
(`get_input_market`), fuels machines and runs work orders. Each of those must
reach the macro math through a registered tool and a standard tick system, not
through a helper only tests call.

## What works - live caller chains

1. **Order (mutation).** `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`
   registers `order_input` (order 51, phase `M/A/E`); its handler calls
   `engine/input-market.ts#placeInputOrder` (inputs.ts line 395), which applies
   `macroAdjustedUnitPriceCents` (input-market.ts lines 771-775) and posts the
   result (lines 921-933).
2. **Board (read).** `tools/registry/markets.ts#marketsToolEntries` registers
   `get_input_market` (order 74, phase `*`); its handler calls
   `tools/registry/market-input-quote.ts#inputMarketQuote` for every catalog
   product (markets.ts lines 2048-2057), which applies the same macro function
   (market-input-quote.ts lines 91-95) and publishes the readout (line 198).
3. **Diesel / work-order fuel.** `engine/machinery.ts#dieselQuoteCentsPerL`
   (line 1424) applies the same coupling; it is called by
   `engine/scheduler/index.ts` (line 2135, work-order fuel settlement),
   `engine/observe.ts` (line 287, fuel quote in observation),
   `tools/registry/inputs.ts` (line 967) and
   `tools/registry/machinery-logistics.ts` (line 845).
4. **The close.** `engine/market-system.ts#createMarketSystem` (line 433)
   calls `stepMarketPrices` (line 469); the market system is in the standard
   system set (`engine/systems.ts#createStandardSystems`, `'markets'` at line
   144), asserted by `engine/tick.ts#assertSameSystemSet`.

No helper in the macro chain is orphaned: `commodityReferenceMovePct` has
three production call sites, `macroAdjustedUnitPriceCents` three,
`macroCouplingReadout` two, `inputMarketQuote` one (the board). The only dead
*parameter* is `energyMovePct` (F1).

## What is broken or missing

Nothing in the wiring itself. The defect is what the wiring passes: energy is
always zero (F1), and the reference includes seasonality (F2).

## Verdict

**Works.** The macro coupling is on the live read path and the live mutation
path, and it reaches fuel settlement too.

## Evidence

source-verified: `tools/registry/inputs.ts#inputsToolEntries`,
`engine/input-market.ts#placeInputOrder`,
`tools/registry/markets.ts#marketsToolEntries`,
`tools/registry/market-input-quote.ts#inputMarketQuote`,
`engine/machinery.ts#dieselQuoteCentsPerL`, `engine/scheduler/index.ts`,
`engine/market-system.ts#createMarketSystem`, `engine/systems.ts#createStandardSystems`.
