# Stage 6 — Payback

Question: does energy capital genuinely pay back over a season?

## What works

- **source-verified** `energyPaybackYears(technology)` is
  `capitalCentsPerAcre / annualRevenueCentsPerAcre` (9,000,000/1,200,000 = 7.5 years solar,
  8.75 wind), and `energyNavDeltaCentsPerAcre` adds resale + annual revenue − capital −
  decommission. Both are published on the conversion result.

## Gaps

- **source-verified** payback uses the flat contract, not metered output: it ignores
  `solarMj`, `capacityKw`, `performanceRatio`, structure condition and the contracted
  floor. A site in a cloudy year or a damaged structure has the same advertised payback as a
  perfect one, which is exactly the "payback ignores metered output" prompt caveat.
- Within a single 365-day run the payback cannot complete (7.5 years), so the metric is
  informational only; there is no terminal-value treatment of the energy site beyond NAV.
- `energyNavDeltaCentsPerAcre` books one year of revenue against full capital, so it
  understates a multi-year asset unless read as a per-year delta.

## Fix

- `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears`: accept the site's
  metered `lastSettledKwhGenerated` and tariff (or a solar total) and compute
  `capital / realized annual revenue`, falling back to the flat quote only before the first
  settlement. Document the horizon caveat.
