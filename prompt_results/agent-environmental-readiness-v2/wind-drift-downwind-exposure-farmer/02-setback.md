# Stage 2 - Setback

## What works (source-verified)

- `driftSetbackDistanceM({baseBufferM, windMs})` returns
  `round(baseBufferM + max(0, windMs - 5) * 6)`: the setback grows with wind
  speed above 5 m/s on top of the product label buffer (weather.ts 1685-1696).
- It is consumed by the complaint geometry (crop-interventions.ts 279-282),
  bee exposure (bees.ts 224-227) and the observation readout
  (observe-views.ts 821-824).
- `bufferMet` is a real hard gate in `checkApplicationLabel`
  (application-constraints.ts 331-344, 519-534) and in the zone/standard block
  checkers (work-order-label-checks.ts 250-309, 429-432).

## Gaps for an agent

- The **enforced** setback is the fixed label `bufferM`; the wind-widened
  setback never reaches a gate, and it is direction-blind (wind speed only).
  A 20 m/s wind does not widen the required setback (WD-M2, prior M2).
- Caller `bufferM` on `spray_field` *overrides* the label buffer rather than
  adding to it, so `bufferM: 0` clears the `BUFFER` hard block, and the same
  value shrinks the settlement exposure base (WD-H2).
- The `6 m per m/s` coefficient has no calibration register entry (WD-L2).
- The wind-widened setback is used as an inner cutoff in the deposition
  function, which zeroes exposure for the closest targets as wind rises
  (WD-H3).

## Verdict

**Reachable and functional as a label gate**, but the setback is not
wind-scaled or direction-aware where it is enforced, and the caller can shrink
it. See WD-H2, WD-H3, WD-M2, WD-L2.
