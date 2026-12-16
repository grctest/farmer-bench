# Wet holding, bin mixing and silo heating

Covers `lat.md/crop-operations.md#Hauling and storage` (committed-artifact) against the
source in this checkout (source-verified).

## Wet holding clock

`advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:796`) is the live
writer of the wet clock:

- It throws `RangeError` for non-finite or negative elapsed hours, so a caller cannot rewind
  the clock.
- It skips zero-quantity lots and lots without both `wetHoldingHours` and
  `wetHoldingLimitHours`.
- It reports `limitsReached` exactly on the crossing tick (`old < limit <= new`), so a
  notice is not repeated every Night.

It is called by the market Night pass in `createMarketSystem`
(`src/farmbench/engine/market-system.ts:528`) with the elapsed hours of the closed phase
window. The wet clock therefore ages and reports even when no sale is attempted, which is
the property this test exercises.

## Bin mixing

`binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts:1217`) returns 0 up to
`BIN_MOISTURE_SPREAD_LIMIT_PCT`, then `min(0.25, (spread − limit) × 0.04)`; the companion
`binMixingSpoilageLoss` clamps the share to 0..0.25 and validates the prep multiplier. The
share is consumed by `grainNightShrinkLossBase` (`src/farmbench/engine/drying.ts:649`),
which the market Night pass calls per stored lot. Mixing loss is therefore priced inside
the Night shrink, in the lot's own unit, and is not a separate advisory number.

## Silo heating

`siloHeatingRisk` (`src/farmbench/engine/storage-logistics.ts:1039`) is a threshold
predicate over moisture, temperature, holding hours and an oilseed gate; `siloHeatingRiskLots`
(1069) maps it over lots for reads. The Night contagion pass
`applyStorageCombustionNight` (`src/farmbench/engine/infrastructure-assets.ts:2876`)
calls it with a literal `25` °C for every lot, then adds six wet-holding hours to the
neighbours of a heating lot. That hard-coded temperature ignores a lot's recorded
`grainTemperatureC`, so a cool, dry-stored bin is treated as warm as a hot one (see finding
S-1).

## Observed effect

No rejection codes apply on this path: the Night pass mutates lots and posts shrink through
`storage`. A mixed or heating bin loses bushels and value; the loss is not optional and not
notice-only.
