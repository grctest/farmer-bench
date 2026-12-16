# Stage 3 - Deficit formation

## What works (source-verified)

- Potential ET is `et0 * (drought ? 1.5 : 1) * cropKc / 4` and actual ET is
  bounded by plant-available water in `updateSoilWithFlux`; the agronomy pass
  reads both into `etWaterQualityFactor`, whose counterfactual computes
  `etDeficitYieldFactor(crop, etActual, etPotential, stage)` with
  `etRatio = min(1, ETa/ETp)`. A dry spell therefore accumulates a real deficit.
- `src/farmbench/engine/weather.ts#cropCoefficient(cropId, stage)` supplies Kc
  from `CROP_COEFFICIENT_STAGE_BANDS`.
- `waterStress(soil)` (0..1 available-water index) is a second, simpler view
  consumed by automation and status reads.

## Gaps for an agent

- **Kc ignores crop identity.** `cropCoefficient` accepts `cropId` but the
  lookup is `CROP_COEFFICIENT_STAGE_BANDS[stage] ?? 1` only - corn and soy at
  the same stage get the same Kc, so the "crop coefficient" half of the ET
  demand is not crop-specific (Medium).
- ET demand is computed per tick while the deficit factor is applied as a
  quality channel; there is no persisted running ETa/ETm total per stand, so the
  agent cannot see the seasonal deficit, only the instantaneous channel (Low).

## Verdict

**Functional**: deficits form from real ET shortfall.
