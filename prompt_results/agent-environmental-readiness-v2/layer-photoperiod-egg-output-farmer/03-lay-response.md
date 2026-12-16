# Stage 3 — Lay response

Question: does `layerLayMultiplier` change the daily egg count from the persisted light hours and molt state?

## What works

- **source-verified** `layerLayMultiplier(batch, clock)` returns `lightFactor × shellFactor × age`, where `lightFactor = clamp((light − 10)/(14 − 10), 0, 1)` with `light = batch.photoperiodHours ?? 12`, `shellFactor = shellQualityPct/100` and `age = layerAgeFactor(batch, clock)`. It returns exactly 0 unless `batch.phase === 'laying'`, so molt suppresses output.
- **source-verified** the multiplier is consumed by the nightly layer accrual (see [04](04-night-write.md)), so light really drives production.
- **source-verified** the ramp starts at 10 h, so 8-10 h all produce zero - the minimum tool setting of 8 is below the productive floor.

## Gaps

- The light response is linear and saturates at 14 h; there is no diminishing return or decline above 16-17 h.
- The phase check is binary: a molting bird produces exactly zero, then snaps back to full after recovery, instead of a persistency curve.
- The age factor is hidden from the status readout (stage 1).

## Fix

- Model a persistency curve through molt (`layerProductionFactor` already applies photoperiod and molt multipliers in the daily tick - consolidate on it) and publish the three factors.
