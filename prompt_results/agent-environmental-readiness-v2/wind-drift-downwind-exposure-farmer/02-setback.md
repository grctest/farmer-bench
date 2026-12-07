# Stage 2 — Setback

Does drift setback distance scale from wind speed and direction rather than a
fixed label number?

## What works

- `driftSetbackDistanceM` (`weather.ts:1619`) is
  `round(baseBufferM + max(0, windMs - 5) * 6)`: setback grows 6 m per m/s above
  5 m/s, so it is continuous in wind speed, not a fixed label number.
- It is used at the real call sites: `sprayPassGeometry`
  (`crop-interventions.ts:279-282`), `bees.ts:215`, `crop-operations.ts:977-980`
  and the observation (`observe-views.ts:616`).
- Direction enters the deposition/off-target geometry, not the setback radius
  itself (a radius is direction-independent by construction).

## What is broken or missing for an AI agent

- **Setback is not used by the enforcement gate.** `driftOffTarget`
  (`application-constraints.ts:463`) is a binary `windTowardSensitive &&
  windMph >= 5`, and `checkApplicationLabel` uses only that. The continuous
  setback changes the deposit/complaint geometry but not whether the label
  refuses the spray.
- **Unit mixing at the boundary.** The label gate compares `windMph` against
  `DRIFT_MIN_WIND_MPH = 5`, while `driftSetbackDistanceM` and the complaint risk
  use `windMs` with a 5 m/s pivot. 5 mph ≈ 2.24 m/s, so the label gate and the
  continuous model use different physical thresholds (see D-04).
- **Base buffer defaults to 0** when no label/buffer is supplied
  (`crop-interventions.ts:360-363`), so an unlabeled product gets only the
  wind-driven term.

## Fix

1. Feed the computed setback into the label check (or make the label check call
   the same decision function).
2. Use one unit throughout (`windMs` with `DRIFT_MIN_WIND_MS`, or mph with
   `windMphFromMs`).
3. Require a base buffer for drift-exposed products.
