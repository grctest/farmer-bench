# Stage 3 - Water holding and stress onset

## What works (source-verified)

- Available water is `fieldCapacityMm - wiltingPointMm`; `updateSoilWithFlux`
  clamps soil water between wilting point and field capacity and bounds ET by
  plant-available water, so a dry field cannot evapotranspire below the wilting
  point.
- `src/farmbench/engine/soil.ts#waterStress(soil)` returns a 0..1 index from the
  available-water fraction; it is consumed by
  `src/farmbench/engine/agronomy.ts` (line 1949, as the `legacyWaterQuality`
  input to `etWaterQualityFactor`), `src/farmbench/engine/automation.ts` (line
  590, irrigation timer decision) and `src/farmbench/tools/registry/observability.ts`
  (line 912, status read). These are real consumers, not a dead helper.
- The live yield path is the stage-weighted Ky ET deficit:
  `src/farmbench/engine/yield.ts#etDeficitYieldFactor` with
  `#WATER_STRESS_KY`, and `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`
  publishes the agent-facing readout.

## Gaps for an agent

- Two stress notions coexist: the simple available-fraction `waterStress` and
  the Ky ET-deficit factor. They can disagree (e.g. a hot windy day with water
  available has ET deficit but low `waterStress`), and the observation shows
  both without saying which is settlement. `lat.md/crops.md` documents
  `yield.ts#waterStressFactor` as advisory, but `soil.ts#waterStress` is a
  different function with live callers (Medium: naming collision, unclear
  authority).
- No tool reports wilting-point proximity in days of remaining water for a
  given crop ET, so the agent must estimate onset itself (Low).

## Verdict

**Functional**: stress bites when water is exhausted, through both paths.
