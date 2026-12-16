# Stage 1 — Orientation

**Question:** can the agent see active supply shocks and current fuel/fertilizer
quotes before committing to a sale?

## What the source shows

- `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext` projects active
  shock records with `context: 'input-cost'`, `salePriceEffect: 'none'`, the
  expired records, the tightest `rationingPct`, the stacked `priceMultiplier`
  and the max severity. It is the read-side authority for shock context.
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` returns
  per-product quotes including `shockIds`, the supplier multiplier, discounts,
  availability/rationing, substitutes and `basePriceProvenance`.
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` is the purchase
  surface; `get_market_prices` covers output quotes.
- `src/farmbench/engine/observe.ts#buildObservation` carries the market and
  input-market slices each round.

## Verdict

**Works for the input leg.** The agent sees shock ids and the multiplier before
buying inputs. The output-sale leg has no shock signal by construction (F1).

## Evidence

Source-verified: `engine/market-rhythm.ts#supplyShockReadContext`,
`tools/registry/market-input-quote.ts#inputMarketQuote`,
`tools/registry/inputs.ts#inputsToolEntries`.
