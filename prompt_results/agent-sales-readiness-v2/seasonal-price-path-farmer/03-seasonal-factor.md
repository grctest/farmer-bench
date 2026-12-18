# Stage 3 — Seasonal factor: do pre-harvest and harvest pulses land where documented?

## What the docs promise

`lat.md/events-markets.md#Markets and prices`: `DEFAULT_PRICE_PROFILES` sets
pre-harvest peaks and harvest discounts (a 4% pre-harvest premium, 10% harvest
discount), and `stepMarketPrices` advances the path with
`seasonalMarketFactor`. The crop year is March–February (`lat.md/weather.md`,
`lat.md/core-primitives.md#Calendar`), so day 150 is late July and day 225 is
mid-October for corn.

## What the code does

`src/farmbench/engine/markets.ts#seasonalMarketFactor(crop, day, profiles)`:

```
preHarvestPulse = exp(-0.5 * (circularDayDistance(day, preHarvestPeakDay) / 45)²)
harvestPulse   = exp(-0.5 * (circularDayDistance(day, harvestPeakDay) / 36)²)
factor = 1 + 0.04 * preHarvestPulse - 0.10 * harvestPulse
```

The widths 45 and 36, the 4% premium and the 10% discount are private literals
(`markets.ts:476-480`, `555-564`). Live callers: `stepMarketPrices` (both the
prior-day and today target) and `futuresQuoteCents` (expiry/current season
ratio). It is exported through `public/engine-markets.ts` but is not a tool.

## Probe result (`--seed 1`, corn)

`probes/probe-market-path.ts`:

```
seasonalFactorsCorn: day150 1.02858, day225 0.90997
seasonalExtremesCorn: max {day 134, 1.03345}, min {day 229, 0.90918}
realized365: yearMean 454.19
             preHarvestWindowMeanDay150 458.91
             harvestWindowMeanDay225    399.45
deviation.stdPct: 2.897
```

## What works

- Both pulses are present and in phase with the crop calendar: the harvest
  discount is clearly realized (399.45 vs 454.19 year mean), and the combined
  factor bottoms at day 229, close to the profile's day 225.
- The factor is a pure function of day and profile, so futures expiry/spot
  ratios use exactly the same seasonal basis as the path.

## What is broken / missing for an AI agent

1. **The pre-harvest pulse is not the documented 4% and is buried in noise.**
   At the profile's own `preHarvestPeakDay` (150) the factor is only
   `1.02858` because the harvest discount (36-day width, 75 days away) is
   already pulling it down. The combined maximum is at day 134, not day 150, so
   the field name `preHarvestPeakDay` does not name the peak. The realized
   ±5-day mean at day 150 (458.91) is within one standard deviation of the year
   mean (454.19, σ ≈ 13 cents), so a single season cannot distinguish the
   "premium" from noise.
2. **Degenerate livestock profiles.** `cattle` and `hog` set
   `preHarvestPeakDay === harvestPeakDay === 210` (`markets.ts:424-433`), so at
   that day the 4% premium and 10% discount exactly cancel into a net 0.94
   discount; there is no pre-harvest peak at all.
3. **No calibration or provenance.** The amplitudes and widths have no
   provisional-register row, no calibration band and no agent readout. The
   profile docstring itself calls the peak days "provisional code literals".
4. **Winter wheat's pulse is unreachable in year one.** The run opens with no
   standing crop; winter wheat cannot be harvested inside 365 days (the
   documented 730-day horizon), so its day 85/130 pulses cannot drive an
   in-year sale.

## Fix

- Give `MarketPriceProfile` optional `pulseWidthDays` and `preHarvestPremiumPct`
  / `harvestDiscountPct`, defaulting to today's literals, and read them from the
  crop catalog where available.
- Separate the livestock pre-harvest and harvest days (or drop the pre-harvest
  pulse for livestock).
- Add a provisional-register + `CALIBRATION_BANDS` entry for the seasonal
  amplitude, and expose the factor through `get_market_prices`.
- Replace the hard-coded `365` in `circularDayDistance` with
  `DAYS_PER_CROP_YEAR`.
