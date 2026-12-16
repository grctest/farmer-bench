# Findings and fixes - dryland water stress

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. The `irrigated` flag is season-sticky and double-counts irrigation

- Evidence: `src/farmbench/engine/agronomy.ts#createAgronomySystem` derives
  `irrigated` as any irrigation event in the current year for the field
  (line ~1941-1945), and `#etWaterQualityFactor` returns the
  `irrigatedFactor` branch when true; `#etWaterQualityCounterfactual` computes
  that branch with `etPotentialMm * 0.85`. The actual soil water already
  includes the irrigation water (`updateSoilWithFlux` ET is bounded by it).
- Impact: one irrigation pass cuts the ET-potential denominator by 15% for the
  rest of the year, on every day, regardless of further watering - a hidden
  yield credit on top of the real soil-water benefit. The prompt's note calls
  the flag inert; source reading shows it is live and over-broad.
- Fix: replace the year-wide `.some(...)` with a per-tick test of water applied
  this tick (or remove the 0.85 adjustment and let `etActualMm` carry
  irrigation), and add a test that a single early irrigation does not change
  Ky on a later dry day.

## Medium

### M1. `cropCoefficient` ignores the crop id

- Evidence: `src/farmbench/engine/weather.ts#cropCoefficient(cropId, stage)`
  returns `CROP_COEFFICIENT_STAGE_BANDS[stage] ?? 1` and never reads `cropId`.
- Impact: ET demand is stage-only; corn and soybean share Kc at the same stage,
  so the "crop coefficient" does not encode crop-specific water use.
- Fix: key the band table by crop family (e.g. `Record<CropId, Record<stage, number>>`)
  or drop the unused parameter and document the stage-only model.

### M2. Two drought notions (event vs regime) applied inconsistently

- Evidence: `drought` in the agronomy pass is `isEventActive(state.events, 'drought', ...)`
  and drives rain suppression / zero runoff, while `droughtForEt` comes from
  `droughtActiveForState` (event or regime) and drives the 1.5x ET.
- Impact: a drought regime without an event is wet in the runoff calculation
  and dry in the ET calculation.
- Fix: resolve one `droughtNow` value from `droughtActiveForState` and use it
  everywhere in the tick, or document why the two scopes differ.

### M3. No joined "days to stress" decision view

- Evidence: the agent must combine soil water, Kc, forecast ET and stage Ky
  manually; `waterStressKyDiagnostics` returns Ky only.
- Fix: publish `daysToStress` (available water / expected daily ET at the
  current stage) and the crop's critical-stage days beside the Ky readout.

## Low

### L1. Kc/ET flux not persisted per tick

- Fix: expose the last `SoilWaterFlux` and the running seasonal ETa/ETm on the
  stand for post-season attribution.

### L2. Harvest explain does not itemise the water channel

- Fix: add a `waterEtDeficit` limiter row with its loss share to
  `harvestExplainView`.

## Checked and working

- Daily soil water is stepped by infiltration, ET and drainage, not held.
- `WATER_STRESS_KY` is stage-weighted and consumed by the live settlement path.
- `etDeficitYieldFactor` reaches harvested yield and revenue.
- `waterStressKyDiagnostics` discloses the Ky fallback.
