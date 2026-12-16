# Stage 3 — Seasonal factor

**Question:** does `seasonalMarketFactor` place pre-harvest and harvest pulses
into the quoted close on the documented days?

## What the source shows

- `src/farmbench/engine/markets.ts#seasonalMarketFactor` validates `day` in
  1..365, resolves the crop profile and computes circular day distances to
  `preHarvestPeakDay` and `harvestPeakDay`.
- Two Gaussian pulses: `exp(-0.5 * (d/45)^2)` for pre-harvest and
  `exp(-0.5 * (d/36)^2)` for harvest, combined as
  `1 + PRE_HARVEST_PREMIUM * pulse - HARVEST_DISCOUNT * pulse` with
  `PRE_HARVEST_PREMIUM = 0.04` and `HARVEST_DISCOUNT = 0.1`.
- `stepMarketPrices` multiplies the profile base by
  `seasonalMarketFactor(crop, day, profiles)` to form each day's target, and
  computes the prior deviation against the prior day's target, so the season is
  in the reversion target rather than the shock.
- Peak days are per-crop code literals in `DEFAULT_PRICE_PROFILES` (corn
  150/225, soybean 150/225, wheat 85/130, …). The docstring itself says they are
  provisional and catalog provenance is only reported when supplied.

## Verdict

**Works with a gap.** The pulses are real, bounded and sourced from the profile,
but the peak days are unprovenanced code literals (provisional), and the factor
is advisory-shaped: nothing asserts the pulse direction against realized prices.

## Evidence

Source-verified: `markets.ts#seasonalMarketFactor`, `#DEFAULT_PRICE_PROFILES`,
`#stepMarketPrices`. Documented intent: `lat.md/events-markets.md` "Markets and
prices" (4% pre-harvest premium, 10% harvest discount).
