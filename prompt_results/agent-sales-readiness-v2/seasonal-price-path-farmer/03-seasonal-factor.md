# 3. Seasonal factor

**Question:** does `seasonalMarketFactor` actually place pre-harvest and harvest pulses into the quoted close on the documented days?

## Verdict

**Works but unprovenanced and only loosely aligned to the crop calendar.** `seasonalMarketFactor` is a live input to both the evening close and the futures term structure. The pulses reach the close, but the 4% pre-harvest premium is inside the daily noise band, and the corn peak days are code literals that sit ahead of corn's catalog harvest window.

## Source trace

`src/farmbench/engine/markets.ts#seasonalMarketFactor` (line 555):

- validates `day` as an integer in 1..365, else throws `RangeError`;
- reads the crop profile (`profiles[marketCrop(crop)]` or `DEFAULT_PRICE_PROFILES`);
- computes circular Gaussian distances to `preHarvestPeakDay` (σ = 45 days) and `harvestPeakDay` (σ = 36 days);
- returns `1 + PRE_HARVEST_PREMIUM * preHarvestPulse - HARVEST_DISCOUNT * harvestPulse`, with `PRE_HARVEST_PREMIUM = 0.04` and `HARVEST_DISCOUNT = 0.1` (lines 493-494), matching `lat.md/events-markets.md#Markets and prices` ("a 4% pre-harvest premium, 10% harvest discount").

Live callers:

- `stepMarketPrices` computes the prior and current target from it (lines 628 and 644);
- `futuresQuoteCents` uses it at expiry and as-of day (lines 736 and 738), which feeds `get_futures_curve` (`src/farmbench/tools/registry/quotes.ts:151`).

The profile itself is published to the agent by `get_market_prices` (`priceProfiles`) and appears on `get_observation`'s sale rows via quote age.

## Fixed-seed probe (`probes/probe-market-path.ts`, `--seed 1`)

```json
{
  "seasonalFactorsCorn": { "day1": 1.00012, "day105": 1.02387, "day150": 1.02858, "day180": 0.98625, "day225": 0.90997, "day260": 0.93968, "day365": 1.0001 },
  "seasonalExtremesCorn": { "max": { "day": 134, "factor": 1.03345 }, "min": { "day": 229, "factor": 0.90918 } },
  "realized365": { "preHarvestWindowMeanDay150": 458.91, "harvestWindowMeanDay225": 399.45, "yearMean": 454.19 }
}
```

The harvest discount is strongly visible in the realized close. The pre-harvest premium is present in the target but on seed 1 the day-150 close was 450c vs a 460c base (noise overwhelmed the 4% target bump), while the whole-year deviation standard deviation is ~2.9%.

## Crop-calendar alignment (source + probe)

Corn's catalog harvest window is Sep 20 – Nov 10 (`src/farmbench/catalog/data/crops/corn.json#harvest.window`), i.e. run days ~263–314, while the profile puts `harvestPeakDay` at 225. `seasonalMarketFactor('corn', ...)` on seed-independent day values:

```
day 225 -> 0.9100   day 263 -> 0.9444   day 300 -> 0.9887   day 314 -> 0.9953
```

So the deepest discount (day 225) occurs before the crop can be harvested; the residual discount at harvest opening (day 263) is ~5.6%, and it fades through the window. The pattern still creates a real harvest-vs-late-sale spread, but the peak days are not derived from the crop calendar.

## Caveats

- `DEFAULT_PRICE_PROFILES` peak days are documented as "provisional code literals" (`markets.ts:347`) with no catalog or source-register row. See F1/F8.
- A 4% pre-harvest premium is within one noise sigma (~2.8%), so on a single fixed seed it is not reliably observable as a tradable peak without a broader window read.

## Evidence class

`runtime-probed` (seed 1 market-path probe and a direct `seasonalMarketFactor` day probe) + `source-verified` (function, constants, and callers).
