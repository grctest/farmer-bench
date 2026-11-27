# Stage 3 — Hail swath

Question: does localized hail damage a field's panels and structures?

## Design intent

`lat.md/weather.md#Field weather`: hail swaths are field-local and "hail and drift damage feed crop and spray outcomes"; the prior audit noted a 0.35 floor that neutralised swath geometry.

## What works

- `src/farmbench/engine/weather.ts#hailSwathIntensity` (`:1152-1194`) computes a seeded band footprint (perpendicular offset, swath width, core draw) and returns 0 outside the band. `#hailDamageForField` (`:1197-1206`) multiplies regional × swath × risk multiplier. Both are real, bounded helpers.
- `src/farmbench/engine/agronomy.ts:934-972` calls them on the live crop path (seeded with `seed`, current day, field id, wind direction and optional microclimate location/risk multiplier), so the helpers are no longer dead code.

## What is broken / missing

- **Swath geometry is neutralised:** `agronomy.ts:954-963` computes `hailFieldIntensity = Math.max(hailDamageForField({...}), hailActive ? hailRegionalIntensity : 0)`. When hail is active the regional intensity (a positive constant from `HAIL_EVENT_INTENSITY`) wins, so every field takes the same hit regardless of `hailSwathIntensity`. Fields outside the band are not spared — the exact localization the prompt tests does not reach state.
- **No panel/structure path:** grep shows `hailSwathIntensity`/`hailDamageForField` callers only in `weather.ts` and `agronomy.ts`. Panel/structure damage comes from the separate event-level `applyStructureWeatherDamage` path (`events.ts:531-539`), which uses event severity only — not the swath. A panel on a field outside the hail band is damaged identically to one inside it.
- No tool exposes a per-field hail intensity/swath reading; `get_field_status` does not publish one.

## How to fix

- Remove the `Math.max(..., hailRegionalIntensity)` override in `agronomy.ts:954-963`; use `hailDamageForField` output directly (optionally retain a small regional floor only for fields confirmed inside the band).
- Pass `hailSwathIntensity` into `applyStructureWeatherDamage` via an optional `fieldId`/`structureIds` multiplier so panel condition loss tracks the swath, and surface the per-field intensity in `get_field_status`/`buildObservation`.
