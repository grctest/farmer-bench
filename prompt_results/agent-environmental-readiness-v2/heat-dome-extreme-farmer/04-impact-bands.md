# Stage 4 — Impact bands

Do magnitude bands map to real stress on development, flowering and yield
rather than a notice-only message?

## What works

- When a dome is active, `agronomy.ts` reads `activeDome.impactBandMidpoint`
  (`agronomy.ts:1564-1570`) and, for flowering stands above the crop heat
  threshold, multiplies `floweringHeatFactor` by `(1 - domeLossPerDay)`
  (`agronomy.ts:1811-1822`). The midpoint derives from
  `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay')` =
  `(0.05 + 0.1)/2 = 0.075`.
- `floweringHeatFactor` feeds `thermalQuality` (`agronomy.ts:2013-2024`) which
  is consumed by `advanceFieldCrop` and ultimately yield, so the effect is real
  state mutation, not a notice.
- `thermalQuality` also folds `frostSurvivalFactor`, `gradedFrostFactor` and
  `floweringHeatFactor` through `compoundFactor` (`agronomy.ts:2023`).

## What is broken or missing for an AI agent

- **The band is a single fixed midpoint.** Every dome uses 0.075/day regardless
  of severity; the `severityBands` low/high (0.05–0.1) and the
  `EVENT_MAGNITUDES.heat_dome` band (0.7–1.3) never reach agronomy. A high-
  severity dome is indistinguishable from a low one.
- **Only flowering stands are affected.** `domeLossPerDay` is applied solely in
  the `stage === 'flowering'` branch. Vegetative heat stress uses the generic
  `heatStressFactor`, and grain-fill has no dome term, so a dome outside the
  flowering window is agronomically inert (except through the separate kill
  gate).
- **Livestock heat mortality is declared but not wired to the dome.** The band
  `livestockHeatMortality: [0.015, 0.015]` exists in `CALIBRATED_EXTREMES` but no
  code path reads it for the dome event.
- **The kill gate is independent of the dome and uses one hot day.**
  `agronomy.ts:1902-1913` sets `failedStand = true, killCause = 'heat'` whenever a
  flowering stand exceeds the crop threshold and `floweringHotDays >=
  HEAT_DOME_REQUIRED_HOT_DAYS` (=1), regardless of whether a dome event is
  active. The inline comment claims "at least five consecutive days", which the
  code does not implement.

## Fix

1. Compute `domeLossPerDay` from the event's own magnitude:
   `extremeSeverityMidpoint(...) * eventMagnitude('heat_dome', severity)` bounded
   by the band, instead of a fixed midpoint.
2. Add a dome term to grain-fill and vegetative thermal quality (e.g. a lighter
   per-day loss) so the event matters outside anthesis.
3. Wire `livestockHeatMortality` into the livestock heat-load system.
4. Gate the flowering heat-kill on an active dome (or a multi-day streak) and
   make the comment match the code.
