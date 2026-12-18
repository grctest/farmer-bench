# Stage 3 - Reference move

**Question:** does `commodityReferenceMovePct` compute a seeded move from the
actual evening close?

## The loop

Each evening the market system closes the book. Next morning the persona reads
the board, sees the corn close and the derived `commodityMovePct` on every
input quote, and decides whether to book inputs or wait.

## What works

`src/farmbench/engine/input-market.ts#commodityReferenceMovePct(marketPriceCents,
profileBaseCents)` is a pure, guarded deviation in percent:

- non-finite inputs or `profileBaseCents <= 0` -> `0`;
- `marketPriceCents <= 0` -> `0`;
- otherwise `((marketPriceCents - profileBaseCents) / profileBaseCents) * 100`.

The close it reads is real and seeded. `src/farmbench/engine/markets.ts#stepMarketPrices`
(line 568) is the main writer of `pricesCents` (market-rhythm report days also
step it at Night through `engine/market-rhythm.ts#advanceMarketRhythmNight`,
line 235); it returns
unchanged unless the phase is `evening` (line 581), is idempotent within a day
via `lastClose` (line 582), and draws common and per-crop shocks from the
`markets` RNG stream. It is invoked by
`src/farmbench/engine/market-system.ts#createMarketSystem` (line 469), which is
part of the standard system set (`engine/systems.ts#createStandardSystems`,
`'markets'` slot). `engine/markets.ts#marketPrice` (line 645) reads the same
`pricesCents` map and has dozens of callers across markets, lending, programs,
contracts, quotes and observation, so the close is one authority for
sales and for the macro reference.

Callers pass `marketRef.pricesCents['corn']` and
`marketRef.priceProfiles?.['corn']?.basePriceCents`:
`input-market.ts#placeInputOrder` (lines 763-770),
`tools/registry/markets.ts#marketsToolEntries` `get_input_market`
(lines 2040-2047), and `engine/machinery.ts#dieselQuoteCentsPerL`
(lines 1442-1449).

## What is broken or missing

**F2 (Medium) - the move conflates the seasonal price path with the market
deviation.** `pricesCents` is not centred on `basePriceCents`; `stepMarketPrices`
mean-reverts around `profile.basePriceCents * seasonalMarketFactor(crop, day,
profiles)` (lines 626-634). Comparing the close with the raw base therefore puts
the seasonal factor into the "commodity move" that drives every beta.

Probe (pure, seed 1, catalog corn base 460c, 365 evening closes):

```
day 225: corn 403c, base 460c, seasonal factor 0.91
         commodityMovePct = -12.39
         market deviation from seasonal target = -3.72
seasonal factor alone across the year: -9.08% (day 229) .. +3.35% (day 134)
```

So at the harvest peak roughly three quarters of the published move is
calendar, not market. The same distortion feeds `dieselQuoteCentsPerL` and
therefore work-order fuel costs, not only input orders. A second, smaller
component: `pricesCents` carries the event price-spike overlay
(`market-system.ts` lines 497-509), while `basePricesCents` does not, so a
one-day spike also moves input quotes.

## Verdict

**Half-works.** The close is real, seeded and shared; the published "move" is
not a clean deviation. The agent is told a number it cannot decompose.

## Fix

In `src/farmbench/engine/input-market.ts#commodityReferenceMovePct` (or a new
`commodityReferenceTerms` helper):

- compare against the seasonal target
  `profile.basePriceCents * seasonalMarketFactor('corn', day, profiles)`
  rather than the raw base, or
- keep the raw comparison but return `{ totalPct, seasonalPct, deviationPct }`
  and publish all three in the input quote.

Either change moves settlement prices, so put it behind a run-config flag or a
calibration band with a golden review; `docs/reference/scripted-year-baseline.json`
must be regenerated deliberately.

## Evidence

source-verified: `engine/input-market.ts#commodityReferenceMovePct`,
`engine/markets.ts#stepMarketPrices`, `#seasonalMarketFactor`, `#marketPrice`,
`engine/market-system.ts#createMarketSystem`, `engine/machinery.ts#dieselQuoteCentsPerL`.
probe (pure): seed 1, 365 evening closes.
