# Stage 4 - Infection pressure

## What works (source-verified)

- `src/farmbench/engine/pests.ts#diseaseInfectionPressure` requires a
  `kind: 'disease'` profile (`TypeError` otherwise), validates degree-days and
  wetness, and returns a bounded product of thermal share, wetness above half
  the profile's threshold, canopy susceptibility and inoculum
  (`0.6 + 0.4 * inoculum`), clamped 0..1.
- The live call site (`crop-zones.ts#cropWeatherStress`) selects the disease
  profile through `profileForCropState` (the single authority), bootstraps from
  weather and inoculum even at zero persisted pressure, and halves pressure
  when a fungicide was applied recently (`* 0.3`).
- `pestDegreeDayShare` scales thermal pressure by the crop's degree-day
  requirement.

## Gaps for an agent

- Inoculum is estimated from field-history count / 3, not from a persisted
  pathogen load or a residue test; a field with a prior infected crop but no
  history rows reads zero inoculum (Low).
- The conversion from wetness hours to pressure is per profile but the profile
  thresholds are not disclosed to the agent (Low).

## Verdict

**Functional**: wetness hours really convert into bounded disease pressure.
