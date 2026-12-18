# Stage 3 - Deficit formation

Re-audit against the current tree. Evidence **source-verified**; no runtime
probe or season run was executed.

## What works (source-verified)

- Potential ET is `et0 * (droughtForEt ? 1.5 : 1) * cropKc / 4`
  (`src/farmbench/engine/agronomy.ts` ~1952); actual ET is the settled
  `waterFlux.evapotranspirationMm` (~1950), bounded by plant-available water in
  `src/farmbench/engine/soil.ts#updateSoilWithFlux`.
- The ratio feeds `etDeficitYieldFactor(crop, ETa, ETp, stage)` with
  `etRatio = min(1, ETa/ETp)` (`src/farmbench/engine/yield.ts` ~312-328), so a
  dry spell does accumulate a real deficit on the whole-field path.
- `src/farmbench/engine/weather.ts#cropCoefficient` supplies Kc from
  `CROP_COEFFICIENT_STAGE_BANDS` and is consumed by the tick.

## Gaps for an agent

- **Kc only scales the denominator.** Actual ET is capped at reference `et0`
  in the soil flux, so with Kc 1.15 at flowering the ratio is at most 0.87
  even in saturated soil, and the corn flowering Ky 1.5 turns that into a
  factor of at most 0.805 - below the alert threshold (High, **H2**).
- **Kc ignores crop identity.** `cropCoefficient` never reads `cropId`
  (Medium, **M1**).
- **Two drought scopes.** Under a drought *regime* the denominator is raised
  1.5x but actual ET is not; under a drought *event* both are raised and rain
  is zeroed (Medium, **M2**).
- **Unmapped crops.** Pumpkin has no Ky entry; the readout says Ky 0 with a
  fallback flag while the linear availability index still applies
  (Medium, **M7**).
- **Zoned stands.** The agronomy zone pass supplies no water quality, so zone
  crops never accumulate an ET deficit at all (Critical, **C1**).
- There is no persisted running ETa/ETm per stand, so the agent cannot see the
  seasonal deficit, only the latest channel value (Low, **L1**).

## Verdict

**Partially functional.** A deficit forms from real ET shortfall on the
whole-field path, but it is not a clean ET deficit: Kc inflates the
denominator without raising demand, and the default zoned path bypasses the
channel entirely.
