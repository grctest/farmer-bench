# Stage 5 — Photoperiod

**Verdict: Functional only as a brake; not a bidirectional pacemaker.**

## Design intent

`lat.md/crops.md#Crop development` expects day length to accelerate or delay flowering for sensitive crops.

## Traced caller chain

`dayLengthHours(day, DAYLIGHT_LATITUDE_DEG)` (`agronomy.ts:641-656,719`) → `photoperiodFactor` → `Math.min(1,…)` in `effectiveGddForDay`.

## What works (evidence)

- [source-verified] `photoperiodFactor` is a correct bounded response curve (`phenology.ts:944-962`).
- [runtime-probed] Seed-1 day length at lat 42 spans 8.93–15.07 h.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `Math.min(1, photoperiodFactor(...))` clamps out any >1 acceleration (`phenology.ts:1003-1013`).
- [source-verified] Critical hours 12 and sensitivity 0.5 hardcoded; gating via `vernalizationIncluded || cropId === "winter_wheat"` (`agronomy.ts:185-188,703-705`).
- [runtime-probed] `DAYLIGHT_LATITUDE_DEG=42` used at `:719`; `AMES_ANCHOR.latitudeDeg=42.03` unused.

## How to fix

- Allow the bounded ceiling for catalog-declared long-day crops; add a catalog response class/critical hours; pass the anchor latitude.
