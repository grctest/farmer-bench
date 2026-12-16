# Stage 3 - Per-field intensity

## What works (source-verified)

- `src/farmbench/engine/weather.ts#hailDamageForField({regionalIntensity, swathIntensity, hailRiskMultiplier})`
  returns `clamp(regional * swath * multiplier, 0, 1)`, so two fields differ by
  their swath intensity and their persisted microclimate risk multiplier.
- In the agronomy tick (`src/farmbench/engine/agronomy.ts` lines 1770-1810) the
  swath intensity is computed per field with that field's wind/day/location,
  and the result is stored in `hailIntensityByField` and the stand telemetry.
- The microclimate catalog (`src/farmbench/engine/weather.ts#MICROCLIMATE_CATALOG`)
  seeds per-field hail-risk profiles at opening, so fields differ by default.

## Gaps for an agent

- **The 30% background floor flattens the spatial signal.** When a hail event is
  active but the field is outside the swath, the agronomy path charges
  `hailRegionalIntensity * HAIL_BACKGROUND_INTENSITY_SHARE` (0.3) instead of
  zero. So the off-swath field takes a third of the regional intensity - the
  "struck vs not struck" distinction is a 0.3 vs up-to-1.0 gradient, not the
  binary the lens describes (Medium; the prompt's High caveat).
- The intensity is a single scalar per field, not per zone, so within-field
  swath edges are not represented on the grid (Low).

## Fix

Make the background share a documented, calibrated term (or zero outside the
swath) and register its band; publish `swathIntensity01` beside
`hailDamagePct`.

## Verdict

**Functional**: per-field intensity is real and varies by position and risk.
