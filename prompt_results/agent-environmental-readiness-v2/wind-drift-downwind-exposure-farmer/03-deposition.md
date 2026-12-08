# Stage 3 — Deposition

Does a continuous deposition factor decide how much product reaches the
target versus moving off-target?

## What works

- `driftDepositionFactor` (`weather.ts:1586`) is continuous: directional
  `cos(alignment)^2`, distance decay `max(0, 1 - distance/maxDistance)`, and a
  wind term `0.4 + 0.6*min(1, windMs/12)`. Winds blowing away, or a target inside
  the setback, return 0.
- It is consumed by the deposit-loss path (`crop-operations.ts:988-1003`), the
  bee exposure path (`bees.ts:241`) and the complaint geometry
  (`crop-interventions.ts:294-301`), so off-target product really reduces what
  reaches the crop.

## What is broken or missing for an AI agent

- **Distance decay is neutralised by the caller.** `weather.ts:1609` computes
  `maxDistance = max(distance, maxDistanceM ?? 2000)`. The two settlement call
  sites pass `maxDistanceM = max(2000, distance * 2)` (`crop-interventions.ts:300`,
  `crop-operations.ts:994`), so for any neighbour beyond ~1 km there,
  `distanceDecay = 1 - distance/(2*distance) = 0.5` exactly and deposition stops
  depending on distance. The bee path (`bees.ts:241-247`) and the observation
  readout (`observe-views.ts:625-642`) omit `maxDistanceM` and use the 2000 m
  default instead, so decay is real below 2 km and zero at/after it - a
  different discontinuity, not the flat 0.5 floor. The model is continuous in
  the formula but inconsistent in practice across consumers.
- **Hard directional cut-off.** `if (alignment > 60) return 0`
  (`weather.ts:1607`) makes deposition discontinuous at 60°, so a 1° wind shift
  flips from a positive value to zero.
- **No absolute distance cap in the default.** With the default `maxDistanceM`
  of 2000, a target at exactly 2 km gets zero, but the callers' 2× override
  keeps a 0.5 floor at any distance, including 50 km.

## Fix

1. Pass a fixed, physically meaningful `maxDistanceM` (e.g. 2 km) instead of
   `distance * 2`, so decay actually falls with distance.
2. Replace the 60° cliff with a smooth taper (e.g. `cos^2` limited to `[0,1]`
   with no hard return).
3. Add a test asserting deposition decreases monotonically with distance.
