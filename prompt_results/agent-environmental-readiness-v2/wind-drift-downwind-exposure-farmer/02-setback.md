# Stage 2 - Setback

## What works (source-verified)

- `src/farmbench/engine/weather.ts#driftSetbackDistanceM({baseBufferM, windMs})`
  returns `round(baseBufferM + max(0, windMs - 5) * 6)`: the setback grows with
  wind speed beyond 5 m/s, on top of the product label's base buffer.
- The spray booking path uses the label buffer (`CROP_PROTECTION_LABELS[...].bufferM`)
  and the community drift decision uses the wind-widened setback
  (`lat.md/crop-operations.md#Interventions`).
- `src/farmbench/engine/application-constraints.ts#bufferMet` checks the applied
  buffer against the label requirement.

## Gaps for an agent

- The setback is direction-blind: it depends on wind speed only, while the
  deposition that actually matters is directional. A spray upwind of a
  neighbour gets the same setback as one aimed at them (Medium).
- The `6 m per m/s` coefficient is a code constant with no calibration band or
  source note (Low).

## Fix

Feed the directional deposition into the setback (e.g. widen the buffer by the
downwind component `max(0, cos(alignment)) * windMs`), and register the
coefficient as a provisional constant.

## Verdict

**Reachable and functional**; partially continuous (speed yes, direction no).
