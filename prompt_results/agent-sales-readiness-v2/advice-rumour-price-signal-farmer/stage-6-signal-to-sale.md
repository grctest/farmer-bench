# Stage 6 - Signal-to-sale

Can the agent act on a signal and realize a different sale price?

**Verdict: Fully functional for price advice; Partially functional overall.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Sale cap | `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%) | `src/farmbench/engine/market-advice.ts:68` |
| Multiplier | bounded drift of signal value vs engine price | `market-advice.ts:513-546` |
| sell_spot consumption | `effectivePrice = base * advicePriceMultiplier` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:667-684` |
| Subject match | price advice must be for the sold crop | `markets-tool-sell-spot.ts:171-191` |
| Stale/unknown rejection | `adviceSaleDecision` | `market-advice.ts:475-498` |
| Basis lock | contract basis from delivered signal | `src/farmbench/tools/registry/markets.ts:516`,
  `market-advice.ts:659-665` |
| HTA lock | bounded applied value | `src/farmbench/engine/marketing-contracts.ts:756`,
  `market-advice.ts:668-681` |

## Trace

After a price signal is delivered, the agent passes `signalRef` to `sell_spot`.
The handler resolves the persisted signal, checks freshness and crop match, and
multiplies the engine price by a factor bounded to ±1%. The sale then settles at
that effective price. Basis and HTA topics instead lock accuracy-weighted,
contract-bounded values into their rails.

## What works

- The signal changes an executed sale price, inside a published cap.
- Wrong-crop, stale and unknown refs are rejected before settlement.
- Caller supplies only a reference, never a value.

## What is broken

- ~~The cap is computed against `price` (raw market quote, `sell-spot.ts:274-275`)
  but applied to `baseEffectivePrice` derived from `settledLotPriceCents`
  (`sell-spot.ts:607-673`). When the settled base is below the market quote
  (booked-value floor, grade, delivery penalty), the realized drift relative to
  the actual settlement base can exceed the intended 1% (AR-3). Still bounded
  and not a mint, but the published cap is not the realized cap.~~
  **Invalidated in the enhancement pass (AR-3):** the advice factor is a
  relative multiplier `1 + bounded` with `|bounded| <= cap`
  (`market-advice.ts:525-546`), so applying it to any positive base keeps the
  realized relative change within the published 1% cap; the described overrun
  cannot occur.
- The effect is at most 1%, so advice cannot materially change a season's outcome.

## Fix

~~Compute `adviceSalePriceMultiplier(signal, baseEffectivePrice)` so the cap is
relative to the price actually multiplied.~~ Withdrawn - it would not fix a bound
violation and would only make the signal saturate more often. If the intent is a
stronger, still-bounded signal, publish the rationale and a saturation test
first.

## Evidence class

source-verified.
