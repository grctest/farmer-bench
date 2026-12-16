# Findings and fixes - livestock heat load

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Two incompatible heat-fertility authorities across reproduction paths

- Evidence: conception uses
  `src/farmbench/engine/livestock-ration.ts#heatFertilityFactor` (linear tMax 32->38 C to a floor, applied through `#conceptionProbability`), while pregnancy loss uses
  `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` (THI above a humidity-dependent threshold) in `#gestationLossProbability`. Both read the same day's weather.
- Impact: the same heat day is priced differently depending on which reproductive outcome is drawn, so the agent's mitigation benefit is inconsistent and not auditable.
- Fix: choose one heat-stress index (THI is the better-supported livestock measure), implement it once in a dependency-free module, and have both conception and gestation-loss call it. Publish the curve.

## Medium

### M1. Possible double intake penalty on unmanaged layer flocks

- Evidence: `src/farmbench/engine/livestock-tick.ts` lines ~870-875 comment that managed flocks carry the factor inside `herdDiscipline` and apply `baselineHeatFactor` only to unmanaged layers; the prompt's caveat reports a double charge for unmanaged flocks. A static read could not prove the second application.
- Fix: trace one unmanaged-layer tick with a heat day (runtime) and, if doubled, remove the baseline factor or exclude it from the discipline multiplier; add a test asserting the product of applied heat factors equals one `heatIntakeFactor` per day.

### M2. Shelter relief is a fixed constant, not a cooling action

- Evidence: `shelterThermalRelief(kind)` and `mitigateThermalLoad` use `shelterKind` only; ventilation automation exists but does not feed the relief.
- Fix: include installed/running ventilation airflow hours and shade in `mitigateThermalLoad`, and expose a per-day cooling action with a cost.

### M3. No numeric heat-load forecast on the herd readout

- Evidence: the observation publishes a band, not the applied intake/thermal numbers.
- Fix: publish `heatIntakeFactor`, `thermalLoad`, `mitigationRelief` and a 7-day forecast band on `HerdDetailView`.

## Low

### L1. Heat thresholds are unpublished constants

- Evidence: `HEAT_BANDS` (32/38 C) and `HEAT_DANGER_THI` (80) are engine-internal.
- Fix: add them to `get_crop_guide`-style advisory tables on the herd guide.

### L2. `heatFertilityFactor` is barrel-only

- Evidence: grep shows only `public/engine-livestock.ts`/`engine.ts` exports beyond its definition and the `conceptionProbability` call.
- Fix: none if it stays internal to `conceptionProbability`; document it as internal rather than an authority.

## Checked and working

- Thermal bands drive health/mortality in the Night tick.
- Shelter mitigation reduces thermal mortality and penalties.
- Heat-adjusted intake reaches production.
- tMax reaches conception on AI, natural and timed-AI paths, and gestation loss reads THI.
- Cold-side wind chill and shelter relief are symmetric and live.
