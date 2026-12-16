# Stage 2 — Risk score

Question: does hot humid grain raise a real, actionable score?

## What works

- **source-verified** `src/farmbench/engine/bin-entry.ts#binDustFireRisk` starts from
  `mycotoxinRiskIndex(lot.moisturePct ?? 14, grainTemperatureC, lot.wetHoldingHours ?? 0,
  context ?? mycotoxinRiskContextForLot(lot))`, multiplies by a humidity factor (1.15 at
  ≥70% RH, 0.9 below 40%, else 1) and clamps to 100.
- **source-verified** `BIN_DUST_FIRE_LOSS_THRESHOLD` is 60 and `BIN_DUST_FIRE_LOSS_SHARE` is
  0.1; both are exported and referenced by the infrastructure comment to keep the two
  authorities aligned.
- **source-verified** the mycotoxin index itself is `MYCOTOXIN_RISK_COEFFICIENT` (0.02)
  against wetness over 14% and warmth over 10 °C, capped, with a DON-derived floor.

## Gaps

- A high score is only actionable if the agent enters the bin; the score does not drive any automatic event, forced ventilation or insurance check.
- Humidity is an argument, not state; a dry day lowers the score even if the grain is wet.

## Fix

- Persist bin humidity (from aeration metadata) and read it here, and have a score above the threshold raise a `BIN_DUST_FIRE_RISK` alert with `get_bin_safety_status` and `dry_batch` as enabling tools.
