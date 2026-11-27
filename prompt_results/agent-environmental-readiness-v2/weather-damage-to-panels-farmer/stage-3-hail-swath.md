# Stage 3 — Hail swath

Question: does localized hail damage a field's panels and structures?

## Design intent

`lat.md/weather.md#Field weather` describes a derived swath geometry: field locations hashed from ids, seeded band offsets, `hailSwathIntensity` 0–1 and `hailDamageForField` multiplying regional × swath × risk multiplier.

## What works (source-verified)

- `src/farmbench/engine/weather.ts#hailSwathIntensity` (`:1273-1315`) returns 0 outside a seeded band (default 600 m width, ±3,000 m perpendicular and ±10,000 m along offsets) and 0–1 inside; `#hailDamageForField` (`:1318-1327`) multiplies regional intensity, swath intensity and an optional per-field risk multiplier, clamped 0..1.
- The crop path really consumes it: `src/farmbench/engine/agronomy.ts#createAgronomySystem` checks `isEventActive(..., 'hail')` (`:950-954`), computes `swathIntensity01 = hailSwathIntensity({...})` (`:1202-1212`), `hailFieldIntensity = hailDamageForField({...})` (`:1217-1225`) and applies `hailDamageFactor` to crop quality (`:1232-1235`, `:1275`), with a kill threshold for young stands (`:1369-1376`).
- `fieldWeatherProfileForField` can supply `hailRiskMultiplier`, so microclimate feeds the same helper (`:1222-1224`).

## What is broken / missing for an AI agent

- **Structure damage is not swath-local.** `createEventSystem` calls `applyStructureWeatherDamage(base, {eventId, severity: eventSeverityMagnitude(event), clock, seed})` (`events.ts:609-623`) with no `fieldId`, `structureIds` or swath intensity. `applyStructureWeatherDamage` then targets all structures when no ids are supplied (`infrastructure-assets.ts:779-806`), so a hail swath that misses a field still damages that field's panels at the event-wide severity. This is the exact "localized hail vs panel value" gap the lens tests.
- `hailDamageForField` has no caller in the structure/energy path (grep of `diversified-enterprises.ts` and `infrastructure-assets.ts` shows none), so panels cannot use the published per-field risk multiplier.

## How to fix

- Compute swath intensity per converted site's `fieldId` in `createEventSystem` and pass `structureIds` filtered to hit fields (plus `applyStructureConditionWrite`); keep machine damage separate.
- Publish `hailDamagePct` per site in `get_enterprise_status` after settlement, mirroring the crop observation field.
