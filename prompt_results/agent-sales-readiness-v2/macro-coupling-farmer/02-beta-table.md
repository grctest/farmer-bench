# Stage 2 — Beta table

**Question:** does `MACRO_COUPLING_BETAS` define real per-input betas, and is the
energy leg hard-coded to zero?

## What the source shows

- `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS` is a four-row table:
  `fertilizer { commodity: 0.35, energy: 0.25 }`, `chemical { 0.2, 0.15 }`,
  `diesel { 0.1, 0.6 }`, `feed { 0.45, 0.05 }`. The docstring calls them
  provisional pending external review.
- `#macroCouplingReadout` always reports `energyMovePct: 0`, regardless of index.
- `#macroAdjustedUnitPriceCents(base, index, commodityMovePct, energyMovePct = 0)`
  accepts an energy move, but every caller passes three arguments
  (`input-market.ts#placeInputOrder`, `market-input-quote.ts#inputMarketQuote`,
  `markets.ts` board, `machinery.ts#dieselQuoteCentsPerL`), so `energyMovePct`
  is always the default 0 and the energy beta multiplies zero.
- `#commodityReferenceMovePct` documents "the energy leg has no on-farm ticker
  yet and prices at 0 (Lane A follow-up)".

## Verdict

**Confirmed suspect (F1, Medium).** The betas are real numbers, but half of
each row is dead: diesel's 0.6 energy beta never contributes. The coupling is
commodity-only in practice.

## Evidence

Source-verified: `engine/input-market.ts#MACRO_COUPLING_BETAS`,
`#macroCouplingReadout`, `#macroAdjustedUnitPriceCents`,
`engine/machinery.ts#dieselQuoteCentsPerL`.
