# Stage 4 — Adjusted quote

**Question:** does `macroAdjustedUnitPriceCents` apply the beta to the real
supplier quote?

## What the source shows

- `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` validates
  the base quote and finite moves, returns the base unchanged for a null or
  unknown index, and otherwise returns
  `max(1, round(base * (1 + (commodity * move + energy * energyMove) / 100)))`,
  re-asserting the safe-integer range.
- `placeInputOrder` calls it on the shock-adjusted supplier base
  (`shockQuotedCents`), so supply-shock and macro effects multiply rather than
  replace each other.
- `market-input-quote.ts#inputMarketQuote` calls it on the same
  `product.base_price.amount_cents * shock multiplier` basis for the read.
- Standing and bulk-discount multipliers are applied after the macro quote, so
  they cannot mask it.

## Verdict

**Works for the commodity leg.** The energy term is passed as zero by all
callers (F1). No other gap.

## Evidence

Source-verified: `engine/input-market.ts#macroAdjustedUnitPriceCents`,
`#placeInputOrder`; `tools/registry/market-input-quote.ts#inputMarketQuote`.
