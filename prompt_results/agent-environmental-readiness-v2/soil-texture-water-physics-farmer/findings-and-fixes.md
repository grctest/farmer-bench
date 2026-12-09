# Findings and fixes - soil-texture water physics farmer

Severity-ranked. Counts: Critical 0, High 0, Medium 2, Low 3.

Enhancement pass (re-verified against current `src/farmbench`): Enhanced counts: Critical 0, High 0, Medium 0, Low 6. Dispositions: confirmed 3, corrected 2, invalidated 0, new 1. No runtime probe was run.

---

## Medium

### M-1 (Medium -> Low) Two water-stress authorities disagree
- Evidence: settlement uses the ET-deficit Ky path (`etDeficitYieldFactor`, `WATER_STRESS_KY`), while the agent-facing `waterStress` (`src/farmbench/engine/soil.ts:667`) is used by automation, observation and a legacy agronomy term (`src/farmbench/engine/agronomy.ts:1942`). The relationship between the two is not published.
- Impact: an agent optimizing the index it can see may be scored by a different function.
- Fix: publish `etDeficitYieldFactor` next to `waterStress`, or retire the legacy index from the agent surface and label it advisory.
- Re-verified: `waterStress` at `soil.ts:667-674`; callers `automation.ts:544`, `observability.ts:874` (sorghum only), `agronomy.ts:1942`; `etDeficitYieldFactor` at `yield.ts:308-324`, reached in settlement through `etWaterQualityFactor` (`agronomy.ts:166-180`, called at `:1939`). (source-verified)
- Corrected: settlement does not pick one authority over the other - it composes them as `min(legacyWaterQuality, ET-deficit factor)` (`agronomy.ts:175-180`), so the visible legacy index can only lower the settled factor, never replace the ET path. The Ky diagnostic and `etDeficitFactor` are already published (`observability.ts:902-929`), and the only bare `waterStress` on the agent surface is the sorghum block, which already prefers `etDeficitFactor` when present (`observability.ts:869-900`). Remaining real gap: the composed `etDeficitYieldFactor` and the min rule are not documented for the agent.
- Fix assessment: Needs improvement - publishing a standalone `etDeficitYieldFactor` is right, but "retire the legacy index" would remove a settlement input; label it `cap` instead.

### M-2 (Medium -> Low) Texture-derived observation fields lack an evidence flag
- Evidence: `observe-views.ts:2244-2260` publishes texture, field capacity, wilting point, hydraulic conductivity and infiltration with no `evidenceStatus`; `infiltrationCapacityMm` is `hydraulicConductivityMmPerHour * 2`, a fixed multiplier.
- Impact: the agent cannot distinguish calibrated texture physics from provisional estimates.
- Fix: attach an `evidenceStatus` to each texture-derived field and tag the `*2` infiltration relation.
- Re-verified: the five fields are still at `observe-views.ts:2244-2260`, and `infiltrationCapacityMm` is still `hydraulicConductivityMmPerHour(...) * 2` (`soil.ts:294-299`). (source-verified)
- Corrected: the field block does carry an `evidenceStatus` - `buildObservation` stamps `evidenceStatusFor('soil-silt-loam-field-capacity-mm')` on every field (`observe.ts:3277-3283`). What is missing is per-property provenance and a tag on the provisional `*2` relation, not any flag at all. Fix assessment: Needs improvement (a per-field flag already exists; add per-property tags instead of a duplicate).

---

## Low

### L-1 Flat 50 mm infiltration fallback when `hours` is omitted
- Evidence: `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:535`) uses `infiltrationCapacityMmForEvent ?? 50`. Production passes `hours: 6` (`agronomy-field-weather.ts:325`), but a new caller that omits `hours` silently loses texture limitation.
- Fix: make `hours` required, or default it to a documented physical value.

Re-verified: fallback at `soil.ts:529-536`; the sole production caller passes `hours: 6` (`agronomy-field-weather.ts:321-328`; only other caller is `updateSoil` at `soil.ts:662-663`). (source-verified)

### L-2 Irrigation advisory is not texture-aware
- Evidence: `IRRIGATION_STAGE_WEIGHTS` and `irrigationWindowAdvice` are stage-based and do not read field capacity or wilting point.
- Impact: sand and clay get the same timing advice despite very different water holding.
- Fix: add a texture-aware deficit term and publish mm-to-field-capacity.

Re-verified: `IRRIGATION_STAGE_WEIGHTS` (`water-rights.ts:819-832`) and `irrigationWindowAdvice` (`:863-876`) read only crop id and stage. (source-verified)

### L-3 Runoff is not surfaced per field
- Evidence: `updateSoilWithFlux` computes runoff but the field observation does not publish infiltrated vs runoff mm.
- Impact: the agent cannot see how texture changed a rain event's fate.
- Fix: publish both in `buildObservation`.

Re-verified: `waterFlux.runoffMm` is produced (`soil.ts:577-589`) but the field block publishes only nutrient runoff (`runoffPKgHa`/`runoffKKgHa`, `observe-views.ts:2204-2207`) and pond depth, not water runoff/infiltration. (source-verified)

## New findings (enhancement pass)

### NEW-01 (Low) Organic-matter water-retention bonus is never applied
- Evidence: `organicMatterWaterRetentionBonusMm` (`src/farmbench/engine/soil.ts:315-324`) is re-exported at `:486-488` but has no caller anywhere under `src/farmbench`; field capacity comes only from the static texture table (`fieldCapacityMmForTexture`, `soil.ts:265-267`), and `withOrganicMatter` changes OM without touching water holding.
- Evidence class: source-verified.
- Why: organic matter is the one texture-adjacent lever the agent can move, yet its documented water-retention effect is a dead end - the soil water limits stay frozen at the opening texture values for the whole season.
- Fix: apply the bonus when OM changes (or when capacity is derived) and persist the resulting `fieldCapacityMm`, keeping `assertSoilState`'s `fieldCapacityMm > wiltingPointMm` invariant (`soil.ts:247-262`).
- Positive regression scenario: raising OM by 1 point raises field capacity by the bonus and available water increases; a low-OM field is unchanged.
- Negative regression scenario: `assertSoilState` still passes for every texture, and texture ordering (sand > loam > clay) is preserved.

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| M-1 | Corrected (Medium -> Low; composition is `min`, not two authorities) | Low | source-verified (`agronomy.ts:166-180,1939-1942`; `observability.ts:902-929`) |
| M-2 | Corrected (Medium -> Low; a field-level evidence flag exists) | Low | source-verified (`observe.ts:3277-3283`; `observe-views.ts:2244-2260`) |
| L-1 | Confirmed | Low | source-verified (`soil.ts:529-536`; `agronomy-field-weather.ts:321-328`) |
| L-2 | Confirmed | Low | source-verified (`water-rights.ts:819-876`) |
| L-3 | Confirmed | Low | source-verified (`soil.ts:577-589`; `observe-views.ts:2204-2207`) |
| NEW-01 | New - dead organic-matter water-retention helper | Low | source-verified (`soil.ts:265-267,315-324,486-488`) |

Counts: confirmed 3, corrected 2, invalidated 0, new 1. Nothing required runtime probing; the texture-vs-texture profit comparison remains unproven without a run (runtime not re-probed).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| M-1 | Low | BY-DESIGN | Settlement deliberately composes `Math.min(legacyWaterQuality, ET-deficit factor)` (`agronomy.ts:174-179`), and the Ky diagnostic is already published (`observability.ts:902-929`); the residual is only agent documentation of the min rule. |
| M-2 | Low | BY-DESIGN | A field-level `evidenceStatus` is stamped on every field (`observe.ts:3277-3283`); the texture fields (`observe-views.ts:2244-2260`) lack per-property provenance, not an evidence flag. |
| L-1 | Low | OPEN | `updateSoilWithFlux` still falls back to `infiltrationCapacityMmForEvent ?? 50` when `hours` is omitted (`soil.ts:529-536`); the production caller passes 6 h (`agronomy-field-weather.ts:321-328`). |
| L-2 | Low | OPEN | `IRRIGATION_STAGE_WEIGHTS` (`water-rights.ts:819-832`) and `irrigationWindowAdvice` (`:863-876`) still read only crop and stage; no texture, field capacity or wilting point. |
| L-3 | Low | OPEN | `waterFlux.runoffMm` is computed (`soil.ts:577-589`) but the field block publishes only nutrient runoff and pond depth (`observe-views.ts:2204-2207`), not water runoff or infiltration. |
| NEW-01 | Low | OPEN | `organicMatterWaterRetentionBonusMm` (`soil.ts:315`) still has no caller beyond its re-export (`:488`); field capacity remains static texture-only (`soil.ts:265-267`). |

Counts: 6 dispositioned - 0 fixed, 0 duplicate, 2 by-design, 0 deferred, 4 open, 0 needs-runtime.
<!-- closure-pass:end -->
