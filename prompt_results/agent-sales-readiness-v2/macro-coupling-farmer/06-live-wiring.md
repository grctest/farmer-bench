# Stage 6 — Live wiring

**Question:** is the input-market quote path actually called during the season,
not just an exported helper?

## What the source shows

- `src/farmbench/engine/input-market.ts#placeInputOrder` is the order handler
  called by `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`
  (`order_input`), which is a registered tool in the standard registry.
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` backs
  `get_input_market` via `tools/registry/markets.ts`.
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` applies the same
  coupling and is called from the machinery/scheduler fuel path.
- All three call `commodityReferenceMovePct` on the persisted corn close and
  `macroAdjustedUnitPriceCents`.

## Verdict

**Works.** Three live callers, including both the read and the mutation path.
No gap.

## Evidence

Source-verified: `engine/input-market.ts#placeInputOrder`,
`tools/registry/inputs.ts#inputsToolEntries`,
`engine/machinery.ts#dieselQuoteCentsPerL`.
