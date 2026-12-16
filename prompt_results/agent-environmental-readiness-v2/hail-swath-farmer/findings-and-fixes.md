# Findings and fixes - hail swath

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. The 30% background intensity floor flattens the spatial signal

- Evidence: `src/farmbench/engine/agronomy.ts` lines 1795-1801: an off-swath
  field under an active hail event receives
  `min(1, hailRegionalIntensity * HAIL_BACKGROUND_INTENSITY_SHARE)` with
  `HAIL_BACKGROUND_INTENSITY_SHARE = 0.3`
  (`src/farmbench/engine/crop-kill-gates.ts` line 22, provisional).
- Impact: every field take a third of the regional intensity, so swath placement
  only changes the loss from 0.3 to <=1.0 and a claim/scout triage cannot
  distinguish struck from unstruck by damage alone. The prompt's caveat names
  this.
- Fix: set the background share to a calibrated (or zero) value, register it in
  `CALIBRATION_BANDS`, and publish `swathIntensity01` alongside
  `hailDamagePct` in the stand telemetry.

### M2. Free microclimate repositioning steers the swath

- Evidence: `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`
  and `src/farmbench/engine/weather.ts#hailSwathIntensity` place the band
  relative to `locationM ?? fieldLocationFromId(fieldId)` (offset clamped to
  +-0.25 in swath units); `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate`
  persists `locationM` without a cost or evidence requirement.
- Impact: an agent can move a field's effective swath position for free - a
  gameability hole in a spatial lens.
- Fix: make `locationM` an operator/evidence-supplied value (or charge for a
  survey), and/or fix the swath centroid to the id-derived geometry for hazard
  purposes while keeping `locationM` for frost/drydown only.

### M3. Swath geometry is not exposed to the agent

- Evidence: no tool output includes band centre/width or a field's distance;
  only `hailDamagePct` is published after the fact.
- Fix: add `swathCentreU`, `halfWidthU`, `peak`, `distanceToSwathM` and
  `swathIntensity01` per field to the hail-day readout in
  `src/farmbench/engine/observe-views.ts`.

## Low

### L1. Stage sensitivity is unpublished

- Evidence: `src/farmbench/engine/yield.ts#hailDamageFactor` stage weights are
  engine-internal.
- Fix: publish the weights in `get_crop_guide` as an advisory table.

### L2. Hail is not a named limiter in the harvest explain block

- Evidence: `harvestExplainView` has no hail row.
- Fix: add a hail limiter with its loss share.

## Checked and working

- `hailSwathForDay` and `hailSwathIntensity` are directional, seeded and per
  field from the day's wind.
- `hailDamageForField` multiplies regional x swath x persisted risk multiplier.
- `hailDamageFactor` is stage-weighted and reaches quality, kill gates and
  harvest; a hail-damaged stand can be replanted and insured.
- Public arming (`arm_disaster_campaign`) and a hail damage alert exist.
