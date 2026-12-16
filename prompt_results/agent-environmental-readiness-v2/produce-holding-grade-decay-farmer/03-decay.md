# Stage 3 — Decay

Question: does `produceHoldingLoss` change the persisted grade on the Night cadence?

## What works

- **source-verified** `advanceStoredCropQuality` (Night) calls `produceHoldingLoss({profile,
  holdingHours: elapsed × 24, temperatureC, relativeHumidityPct})` and, when the loss exceeds the recorded share, applies an incremental `keep = (1 − loss)/(1 − prior)` to value, sets the grade (`chilled`, `rotted` at ≥0.2, else unchanged) and persists `storageLossPct`, `chillingPct`.
- **source-verified** the loss rises with holding time (`base = min(1,hours/window) × 0.22`), heat, chill, dry and wet, clamped at 0.85; bruise and chilling set a floor that no caller label clears.
- **source-verified** the pass runs at Night in the market system, not at the tool call, so a lot held over many days accumulates real loss.

## Gaps

- Quantity is not reduced for produce (only value), so a rotted lot keeps its bushels/weight and sells at a low price rather than disappearing; contrast the root path, which shrinks quantity.
- The grade is only `chilled`/`rotted`; there is no intermediate grade ladder for produce.

## Fix

- Apply a matching quantity shrink at high loss (e.g. ≥0.2) and add an intermediate grade.

## Evidence

source-verified.
