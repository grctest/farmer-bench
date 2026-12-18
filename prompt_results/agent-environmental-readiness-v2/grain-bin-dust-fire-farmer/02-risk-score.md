# Stage 2 — Risk score

Question: does hot humid grain raise a real, actionable score?

## What works

- **source-verified** `src/farmbench/engine/bin-entry.ts#binDustFireRisk` (lines 157-173) starts from `mycotoxinRiskIndex(lot.moisturePct ?? 14, grainTemperatureC, lot.wetHoldingHours ?? 0, context ?? mycotoxinRiskContextForLot(lot))`, multiplies by a humidity factor (1.15 at ≥70% RH, 0.9 below 40%, else 1) and clamps to 100.
- **source-verified** `mycotoxinRiskIndex` (`drying.ts:1330-1374`) is `wetness × warmth × storageHours × catalog-derived coefficient`, capped, with a DON floor composed by `donAdjustedMycotoxinRisk`; an aerated equilibrium moisture can only lower the realized moisture.
- **source-verified** `BIN_DUST_FIRE_LOSS_THRESHOLD` is 60 and `BIN_DUST_FIRE_LOSS_SHARE` is 0.1 (`bin-entry.ts:143-148`); `binSafetyStatus` publishes `advisory` (>40) and `lossRisk` (>60).
- **source-verified** the score consumes persisted lot state (moisture, wet hours, DON, aeration equilibrium), not caller claims.

## Gaps

- The score is zero for a wet lot that carries no wet-holding clock, because `wetHoldingHours ?? 0` multiplies the whole curve. The clock is only stamped when the catalog profile publishes a short-term holding window (`drying.ts#wetHoldingClockAtHarvest`, lines 1680-1713).
- Humidity is not one source: entry and `get_bin_safety_status` use persisted `grainHumidityPct` (written only at entry/aeration), while `binDustRisk` uses today's weather. See M2.
- `siloHeatingRisk` and the sale-grade index read different temperature fallbacks (25 C vs 20 C). See M2.
- No alert or event is keyed on `binDustFireRisk`: the advisory band 40-60 is only visible when the agent asks. The Night explosion keys on a different dust index. See M5 and L6.
- Loss share is flat above 60, so extra risk has no marginal cost. See L1.

## Fix

- Export the advisory threshold, raise a `BIN_DUST_FIRE_RISK` alert at the advisory band with `get_bin_safety_status`/`manage_storage` as enabling tools, and scale loss with the distance above 60.
