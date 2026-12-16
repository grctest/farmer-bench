# Stage 3 — Storage composition

Question: does `mycotoxinRiskIndex` combine moisture, temperature and hours into a bounded index from state?

## What works

- **source-verified** `mycotoxinRiskIndex(moisturePct, grainTemperatureC, wetHoldingHours, context)`
  is `MYCOTOXIN_RISK_COEFFICIENT` (0.02) times wetness over 14% and warmth over 10 °C, bounded to
  0..100, plus the DON-derived floor from `donAdjustedMycotoxinRisk`, the catalog handling
  profile and the lot's persisted aeration equilibrium.
- **source-verified** `mycotoxinRiskContextForLot(lot)` builds the context from the lot's own
  product profile, DON and aeration metadata, so the index is state-derived.
- **source-verified** `effectiveGradeForLot` additionally folds co-stored mate risk
  (`coStoredMycotoxinRisk`, capped at `CO_STORAGE_CONTAGION_SHARE` 0.25), so a warm wet neighbour raises the index of a clean lot.

## Gaps

- The coefficient and the 14%/10 °C bases are provisional engine constants with no calibration band.
- `grainTemperatureC` is optional; when absent, the outlet uses a provisional assumption (correctly labelled) but the preview readout can differ (see stage 1).

## Fix

- Register the mycotoxin coefficient and bases in `PROVISIONAL_REGISTER` and add a calibration band for the sample-grade threshold.
