# Stage 3 — Hail swath

Question: does localized hail damage a field's panels and structures?

## What works

- **source-verified** `src/farmbench/engine/weather.ts#hailSwathIntensity` places a seeded
  band offset perpendicular (±3,000 m) and along (±10,000 m) storm motion with a 600 m
  default width, returning 0 outside and 0–1 inside.
- **source-verified** `hailDamageForField({regionalIntensity, swathIntensity, hailRiskMultiplier})`
  multiplies regional × swath × risk, and the agronomy path applies it to crop kill via
  `crop-kill-gates` with a 0.3 background share outside the swath.

## Gaps

- **source-verified** structures are damaged by the hail event through
  `applyStructureWeatherDamage` with the *event severity*, not the swath intensity: every
  structure on the farm (targets empty, no fieldId) takes the same damage whether it is in
  the swath or kilometres away. The swath geometry never reaches panels.
- An energy installation structure id is the site id, which embeds no field id, so even a
  `fieldId`-scoped call could not match it (the function matches `structure.id`/`name`
  containing the field id, and the name is "solar energy installation").

## Fix

- `src/farmbench/engine/events.ts` (structure damage loop): for `hail`, compute each
  structure's field via its energy site or `state.fields` location and pass
  `hailDamageForField(...)` as the severity to `applyStructureWeatherDamage`.
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`: accept a
  per-structure severity map instead of one global severity.
