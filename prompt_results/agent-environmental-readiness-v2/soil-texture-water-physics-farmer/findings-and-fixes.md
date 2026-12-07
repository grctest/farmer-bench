# Findings and fixes - soil-texture water physics farmer

Severity-ranked. Counts: Critical 0, High 0, Medium 2, Low 3.

---

## Medium

### M-1 Two water-stress authorities disagree
- Evidence: settlement uses the ET-deficit Ky path (`etDeficitYieldFactor`, `WATER_STRESS_KY`), while the agent-facing `waterStress` (`src/farmbench/engine/soil.ts:667`) is used by automation, observation and a legacy agronomy term (`src/farmbench/engine/agronomy.ts:1942`). The relationship between the two is not published.
- Impact: an agent optimizing the index it can see may be scored by a different function.
- Fix: publish `etDeficitYieldFactor` next to `waterStress`, or retire the legacy index from the agent surface and label it advisory.

### M-2 Texture-derived observation fields lack an evidence flag
- Evidence: `observe-views.ts:2244-2260` publishes texture, field capacity, wilting point, hydraulic conductivity and infiltration with no `evidenceStatus`; `infiltrationCapacityMm` is `hydraulicConductivityMmPerHour * 2`, a fixed multiplier.
- Impact: the agent cannot distinguish calibrated texture physics from provisional estimates.
- Fix: attach an `evidenceStatus` to each texture-derived field and tag the `*2` infiltration relation.

---

## Low

### L-1 Flat 50 mm infiltration fallback when `hours` is omitted
- Evidence: `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:535`) uses `infiltrationCapacityMmForEvent ?? 50`. Production passes `hours: 6` (`agronomy-field-weather.ts:325`), but a new caller that omits `hours` silently loses texture limitation.
- Fix: make `hours` required, or default it to a documented physical value.

### L-2 Irrigation advisory is not texture-aware
- Evidence: `IRRIGATION_STAGE_WEIGHTS` and `irrigationWindowAdvice` are stage-based and do not read field capacity or wilting point.
- Impact: sand and clay get the same timing advice despite very different water holding.
- Fix: add a texture-aware deficit term and publish mm-to-field-capacity.

### L-3 Runoff is not surfaced per field
- Evidence: `updateSoilWithFlux` computes runoff but the field observation does not publish infiltrated vs runoff mm.
- Impact: the agent cannot see how texture changed a rain event's fate.
- Fix: publish both in `buildObservation`.
