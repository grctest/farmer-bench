# Stage 2 - Mite growth

## What works (source-verified)

- Growth is seasonal, not flat: the colony tick passes
  `daily_mite_growth * varroaSeasonFactor(day, tMaxC) * MITE_SEASONAL_GAIN / 4`
  as `miteGrowth` (bees.ts line 1306-1318).
- `varroaSeasonFactor(day, tMaxC)` is a Gaussian around `VARROA_BROOD_PEAK_DAY`
  with `VARROA_BROOD_SPREAD_DAYS`, floored at `VARROA_WINTER_GROWTH_FLOOR`, times
  a thermal factor `0.5 + 0.5*clamp((tMaxC-5)/20)` - so warm brood months grow
  mites and cold months nearly stall.
- Mite health damage is gated at `MITE_HEALTH_DEBIT_THRESHOLD` (0.5), shared with
  the advisory so outcome and guidance agree.

## Gaps for an agent

- The season factor is engine-internal and not in the readout (Low).
- The `MITE_SEASONAL_GAIN` multiplier and peak day are not catalog-backed - they are code constants - so an operator cannot tune them (Low).

## Verdict

**Functional**: mite pressure really tracks warm brood months.
