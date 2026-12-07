# Stage 4 — Damage

Is swath intensity converted into real stand damage via a hail damage factor,
with harder-hit fields losing more?

## What works

- `hailDamageFactor` (`yield.ts:431`) is stage-weighted:
  `1 - intensity * weight` with weights planted 0.3, emergence 0.85,
  vegetative 0.7, flowering 0.6, grain_fill 0.45, mature 0.25. It enters
  `physicalQuality` (`agronomy.ts:1723-1766`) and thus yield.
- Young stands inside a hard swath are killed: `hailFieldIntensity >=
  HAIL_KILL_THRESHOLD (0.6)` at emergence/vegetative sets `failedStand = true,
  killCause = 'hail'` (`agronomy.ts:1867-1874`).

## What is broken or missing for an AI agent

- **Damage is capped well below the calibrated band.** `CALIBRATED_EXTREMES`
  publishes `stageDependentLoss: [0.4, 1]` for hail
  (`calibrated-weather.ts:365-369`), but the maximum yield-quality loss from
  `hailDamageFactor` at full intensity is `weight` (≤0.85 at emergence, 0.25 at
  maturity). A mature crop can lose at most 25% to a direct hit, not up to 100%.
- **Only young stands can be killed.** The kill branch is restricted to
  emergence/vegetative; a mature stand in the swath is never lost even at
  intensity 1.
- **Damage is a quality multiplier only.** There is no direct bushel knock-out
  for grain (the doc comment claims "grain is knocked out" but the code returns
  a factor applied to quality).
- **Harder-hit fields do not necessarily lose more after the floor.** Because
  out-of-swath fields keep 0.3, the gap between a hit and a miss is compressed.

## Fix

1. Rescale `hailDamageFactor` so full intensity can approach the published
   `stageDependentLoss` band (e.g. `1 - intensity * max(weight, bandMidpoint)`),
   or reconcile the band with the implemented weights in `lat.md`.
2. Allow mature-stand loss when intensity is high (grain knock-out), matching
   the documented behaviour.
3. Keep the kill threshold but base it on the swath-only intensity, not the
   background-floored value.
