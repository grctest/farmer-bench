# Stage 3 - Deposition

Question: does a continuous deposition factor decide how much product reaches the target versus moving off-target?

## Formula (`weather.ts#driftDepositionFactor`)

```
distance = hypot(target - source)
if distance <= bufferM or distance == 0 -> 0
targetBearing = compass degrees of (target - source)
alignment = angular difference(targetBearing, windDirectionDeg)
directional = alignment >= 90 ? 0 : cos(alignment)^2
maxDistance = max(distance, maxDistanceM ?? 2000)
distanceDecay = max(0, 1 - distance / maxDistance)
windPush = min(1, windMs / 12)
factor = clamp(directional * distanceDecay * (0.4 + 0.6 * windPush), 0, 1)
```

It is continuous in wind speed (windPush linear to 12 m/s), direction (cos^2 taper to zero at crosswind) and distance (linear decay), and returns zero inside the buffer. That is the right shape for a drift lens.

## Problems

- **WD-01 - direction convention conflicts.** Deposition compares the target bearing directly with `windDirectionDeg`, which `DailyWeather` documents as "direction the wind blows toward". `community.ts#driftComplaintRisk` and `application-constraints.ts#windTowardSensitiveFromBearing` instead compare with `(windDirectionDeg + 180) % 360`. One leg peaks downwind, the other upwind. Whichever convention is true, the two cannot both be right, and the complaint probability multiplies deposition by `(1 + risk)`, so an upwind neighbour can still be charged.
- **WD-03 - settlement distance decay never falls below 0.5.** `crop-interventions.ts#sprayDriftExposureFromGeometry` passes `maxDistanceM: max(2_000, distance * 2)`, so `distanceDecay = 1 - distance/(2*distance) = 0.5` for any distance >= 1 km (and 0.5-1.0 below). A neighbour at 10 km keeps half the distance term. In the observation readout no `maxDistanceM` is passed, so `maxDistance = max(distance, 2000)` and decay reaches zero at 2 km - the readout and settlement disagree.
- **WD-05 - geometry inputs differ.** The readout uses a fixed 30 m buffer and the nearest sensitive-only neighbour; settlement uses the product/ticket buffer and every drift-exposed neighbour (including farms and towns).

## Stage verdict

Continuous factor: yes, and it is the better-designed leg. It is undermined by a direction-convention conflict and a distance floor at settlement.
