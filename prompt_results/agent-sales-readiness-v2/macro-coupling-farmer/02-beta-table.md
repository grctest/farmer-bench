# Stage 2 - Beta table

**Question:** does `MACRO_COUPLING_BETAS` define real per-input betas, and is
the energy leg hard-coded to zero (the named suspect seam)?

## The loop

The beta table is static engine data, read on every input quote and every input
order. The persona never sets it; it only observes its consequences in the
quote readout (`betaCommodity`, `betaEnergy`, `energyMovePct`) and in the unit
price.

## What the source shows

`src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS` (line 57) is four
rows of real numbers, documented as provisional pending external review:

| index | commodity | energy |
|---|---:|---:|
| `fertilizer` | 0.35 | 0.25 |
| `chemical` | 0.2 | 0.15 |
| `diesel` | 0.1 | 0.6 |
| `feed` | 0.45 | 0.05 |

The commodity half is live: it multiplies the corn move at every caller. The
energy half is **unreachable**:

- `#macroAdjustedUnitPriceCents(base, index, commodityMovePct, energyMovePct = 0)`
  defaults the energy move to `0` (line 122).
- `#macroCouplingReadout` hard-codes `energyMovePct: 0` for every indexed
  product (line 80).
- All three live call sites pass three arguments:
  `input-market.ts#placeInputOrder` (line 771),
  `tools/registry/market-input-quote.ts#inputMarketQuote` (line 91) and
  `engine/machinery.ts#dieselQuoteCentsPerL` (line 1450).
- There is no energy price series to pass: `engine/markets.ts#MarketState`
  (line 64) has `pricesCents`, `priceProfiles`, `lastClose`, contracts,
  positions, `basePricesCents`, `spikeMultiplier` and provenance - no energy
  index. The only electricity numbers are static constants
  (`engine/water-rights.ts#DEFAULT_ELECTRICITY_CENTS_PER_KWH` 12,
  `engine/power-system.ts#POWER_BUY_CENTS_PER_KWH` 8), not a time series.
- The product catalog declares every input index `correlated_with:
  ["energy", "commodity"]` (`src/farmbench/catalog/data/products/manifest.json`
  lines 16-45) and records `input-index-coefficients` as an unpriced
  requirement ("no numerical index coefficients, volatility, or shock
  distributions", lines 184-188) - so the energy index is a catalog label with
  no runtime counterpart.

## Probe

Seed-1 dispatcher probe with the corn close at 550c (fixture) in an evening
session:

```
diesel board: unitPriceCents 122, betaCommodity 0.1, betaEnergy 0.6, energyMovePct 0
hypothetical macroAdjustedUnitPriceCents(120,'diesel',5,20) = 135
```

So the 0.6 energy beta is worth 15c/L if it ever received a 20% energy move,
but it receives none. Diesel is the most energy-exposed input and the least
coupled in practice: its only live term is `0.1 x corn move` (a 1% corn move
changes 120c/L by 0.12c, usually rounding to zero).

## Verdict

**Confirmed suspect (F1, Medium).** The betas are real numbers, but half of
each row is dead. The coupling is commodity-only in practice, and the readout
advertises an energy sensitivity that cannot price.

## Fix

Pick one, keeping default hashes stable behind an explicit flag:

1. **Wire an energy index.** Add a persisted `energyCentsPerUnit` (or a small
   energy index series) to `MarketState`, advance it on the evening close from
   the same seeded `markets` stream, pass it through `commodityReferenceMovePct`-style
   derivation into every caller (order, board, diesel), and register a
   calibration band. This activates the existing 0.25/0.15/0.6/0.05 betas.
2. **Remove the dead sensitivity.** Delete the `energy` field from
   `MACRO_COUPLING_BETAS` and the `betaEnergy`/`energyMovePct` readout fields
   until the ticker exists, so the table cannot imply a pass-through that never
   happens.

Do not keep publishing an energy beta beside a hard-coded zero move (F5 also
covers the UI consequence).

## Evidence

source-verified: `engine/input-market.ts#MACRO_COUPLING_BETAS`,
`#macroCouplingReadout`, `#macroAdjustedUnitPriceCents`, `#placeInputOrder`;
`tools/registry/market-input-quote.ts#inputMarketQuote`;
`engine/machinery.ts#dieselQuoteCentsPerL`; `engine/markets.ts#MarketState`;
`catalog/data/products/manifest.json`.
probe (dispatch): seed-1 session, `get_input_market` at corn 550c.
