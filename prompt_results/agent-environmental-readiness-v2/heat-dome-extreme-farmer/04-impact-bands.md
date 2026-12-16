# Stage 4 - Impact bands

## What works (source-verified)

- The active dome participates in the agronomy tick:
  `src/farmbench/engine/agronomy.ts` lines 1621-1627 find the active `heat_dome` event and read `impactBandMidpoint`;
  `heatThreshold = stand.upperTempC ?? 32` and
  `thermalQuality = min(heatStressFactor(tMaxC, heatThreshold), frostStressFactor(...))`
  price the day's heat into the quality product.
- The dome's `tMaxUpliftC` raises tMax in the weather read, so the dome indirectly
  drives heat stress, flowering heat rules and kill gates.
- `extremeSeverityMidpoint('heat_dome', 'cornPollinationLossPerDay')` resolves
  the published 5-10% band to 7.5%.

## Gaps for an agent

- **The impact band is telemetry only.** `domeLossPerDay` is written to the
  stand telemetry (line 1913) and the event record (line 2168) but never
  multiplies quality, yield or grain set. The only stress channel is the tMax
  uplift, which is a temperature effect, not the catalogued pollination loss
  (Medium; the prompt's caveat says severity does not reach crop stress).
- `EVENT_MAGNITUDES.heat_dome` (0.7-1.3) feeds `eventMagnitude`, but no dome
  settlement reads it (Low).

## Fix

Apply `domeLossPerDay` in the flowering stage as a quality multiplier (or fold
it into `floweringHeatYieldFactor`), so the published band is settled rather
than displayed.
