# Stage 2 - Setback

Question: does drift setback distance scale from wind speed and direction rather than a fixed label number?

## Path

`weather.ts#driftSetbackDistanceM({baseBufferM, windMs}) = round(baseBufferM + max(0, windMs - 5) * 6)`.

- `baseBufferM` comes from the work order's ticket `bufferM` or the product label buffer (`CROP_PROTECTION_LABELS[productId].bufferM`), defaulting to 0.
- The pivot is a literal `5` in **m/s**.
- The result is used by `driftDepositionFactor` as the minimum distance, by `sprayPassGeometry` at settlement, and by `driftGeometryReadout` in the observation (which hardcodes 30 m as the base).

## What works

- Setback grows continuously and monotonically with wind speed - it is not a fixed label number.
- It is one shared helper, so the gate and settlement compute the same setback for the same inputs.

## Gaps

- **Direction does not enter the setback itself (by design).** The buffer is symmetric; direction is handled by `driftDepositionFactor`. That is defensible, but the prompt's "wind speed and direction" is only satisfied by the combination of the two helpers, not by the setback.
- **WD-10 - threshold units disagree.** The setback pivot is 5 m/s (~11.2 mph), while the drift minimum gate `DRIFT_MIN_WIND_MPH` is 5 mph (2.24 m/s, `DRIFT_MIN_WIND_MS`). Between 5 mph and 11 mph the drift gate treats wind as material while the setback is still at its base. The two literal 5s cannot both be the threshold.
- The observation readout uses a hardcoded 30 m base rather than the product/ticket buffer (WD-05).

## Stage verdict

Scales with wind: yes. Single-unit threshold: no.
