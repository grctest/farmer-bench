# Stage 4 - Infection pressure

## What works (source-verified)

- `src/farmbench/engine/pests.ts#diseaseInfectionPressure` requires a
  `kind: 'disease'` profile (`TypeError` otherwise), validates degree-days and
  wetness, and returns a bounded product of thermal share, wetness above half
  the profile's threshold, canopy susceptibility and inoculum
  (`0.6 + 0.4 * inoculum`), clamped 0..1 (lines 970-1003).
- The live call site (`crop-zones.ts#cropWeatherStress`, lines 1913-1946)
  selects the disease profile through `profileForCropState` (the single
  authority), bootstraps from weather and inoculum even at zero persisted
  pressure, weights canopy susceptibility by stage
  (`CANOPY_SUSCEPTIBILITY_BY_STAGE`, lines 1836-1844) and multiplies by `0.3`
  when a fungicide was applied in the last 21 days
  (`crop-zones.ts#sprayControlRecently`, lines 1961-1996).
- `pestDegreeDayShare` scales thermal pressure by the crop's degree-day
  requirement, and `pestLossBand`/`pestSettlementEconomics` price the same
  profile's loss at harvest (`pests.ts`, lines 820-847, 1234-1286).

## Gaps for an agent

- **Pressure is priced before it is published.** It enters the day's quality
  factor before the stand telemetry is written (M1).
- **Two pressure scales.** Profile selection uses a profile-agnostic call with
  default thermal/wetness thresholds, while the quality that settles uses the
  real profile and accumulated GDD (N6).
- **Inoculum is a history-count proxy.** `min(1, prior same-crop records / 3)`
  rather than a persisted pathogen load; a field with a prior infected crop
  but no history rows reads zero inoculum (L3).
- **Fungicide suppression is a flat `0.3`** independent of product efficacy,
  dose, spray quality or resistance, while the harvest path uses the profile's
  `treatmentEfficacy` (0.55-0.7). That is an uncalibrated constant worth
  aligning when M1's projection is built.
- **Zone stands never run this model at all** (N1).

## Verdict

**Functional for whole-field stands**: wetness hours really convert into
bounded disease pressure and quality loss; zone stands and the timing of the
readout are the gaps.
