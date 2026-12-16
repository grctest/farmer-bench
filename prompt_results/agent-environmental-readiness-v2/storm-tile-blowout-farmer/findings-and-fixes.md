# Findings and fixes — storm tile blowout

Verdict **READY-WITH-GAPS**: storms really blow tiles, capacity really drops and sediment really debits soil, but repair is incomplete and double-chargeable.

## F1 [High] Repair never restores the waterway

- **Where:** `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` (only `tileCondition` is raised).
- **Why:** `applyTileBlowout` cuts `waterwayCondition` to 70% and nothing restores it; sediment loss keeps drawing on the degraded value for the rest of the run.
- **Fix:** restore `waterwayCondition` (to design or a repaired fraction) in `repairTileBlowout`, or price a separate waterway rehabilitation action.
- **Evidence:** source-verified.

## F2 [High] A second queued repair order can charge again

- **Where:** `src/farmbench/tools/registry/infrastructure.ts:1090-1114` (zeroes one bound order) and
  `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (posts `effectData.repairCostCents` without checking `tileBlowout`).
- **Why:** direct repair followed by a stale second order's completion debits structures/cash twice for one blowout.
- **Fix:** refuse to create a second repair order for the same field, and make completion a no-op when `tileBlowout` is already false.
- **Evidence:** source-verified.

## F3 [Medium] Blowout re-roll has no cooldown

- **Where:** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` tile-hazard block.
- **Fix:** add a post-repair cooldown of several days and require a fresh storm to re-roll.
- **Evidence:** source-verified.

## F4 [Medium] Storm flag is event-driven, not weather-driven

- **Where:** `blowoutProbabilityForField` `storm` input.
- **Fix:** select the storm formula from actual wind/rain thresholds and pass event severity.
- **Evidence:** source-verified.

## F5 [Medium] No paired repair-vs-neglect lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add an armed-storm `tile_repaired`/`tile_blown` pair with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F6 [Low] Sediment and waterway condition are not agent-readable

- **Where:** `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`.
- **Fix:** publish `waterwayCondition` and annualized sediment loss with an enabling path.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `stormTileBlowoutProbability` responds to rain, wind, slope and condition.
- **source-verified** `applyTileBlowout` cuts tile and waterway condition; `effectiveDrainageCoefficientMmPerDay` prices the loss.
- **source-verified** the Night agronomy loop rolls blowout and queues a repair order.
- **source-verified** waterway sediment reaches a real nightly soil debit.
