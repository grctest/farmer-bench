# Stage 3 - Hail swath

Question: does localized hail damage a field's panels and structures, or only its crops?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **The swath model is real.** `hailSwathIntensity` places a seeded band offset perpendicular and along storm motion, uses a default 600 m width (minimum 50 m), returns 0 outside the band and 0-1 inside (`src/farmbench/engine/weather.ts:1532-1589`). `hailDamageForField` multiplies regional intensity by swath intensity and a per-field risk multiplier (`src/farmbench/engine/weather.ts:1592-1606`).
- **Crops get the swath.** The agronomy path applies `hailDamageForField` with the field's own geometry and the background share outside the band (`HAIL_BACKGROUND_INTENSITY_SHARE`, 0.3).
- **Infrastructure assets get the swath when they carry a field id.** Inside `applyStructureWeatherDamage`, the asset branch scales hail severity by `hailSwathIntensity({ seed, day, fieldId: asset.fieldId })` when `eventId === 'hail'`, `asset.fieldId` exists and a seed is supplied (`src/farmbench/engine/infrastructure-assets.ts:1379-1396`).

## What is broken or missing

1. **Structures get no swath.** The structure loop (`src/farmbench/engine/infrastructure-assets.ts:1308-1370`) has no hail term at all: it applies `severity * MAX_STORM_STRUCTURE_DAMAGE_PCT` to every structure in `targets` (or every structure when no target set). WD-01.
2. **The event call supplies no targets or field id.** `createEventSystem` calls `applyStructureWeatherDamage` with `eventId`, severity, `assetIds`, `clock` and `seed` only (`src/farmbench/engine/events.ts:1183-1204`). With `structureIds` undefined and `fieldId` undefined, the structure loop's filters are both bypassed, so every structure - panels included - takes the same regional damage.
3. **The energy installation structure has no field id to filter on anyway.** `convertFieldToEnergy` creates `{ id: site.id, name: '<technology> energy installation', ... }` (`src/farmbench/engine/diversified-enterprises.ts:752-765`); the id is `ENERGY-...` and the name contains no field id, so even if the caller passed `fieldId`, the structure would be skipped (`!structure.id.includes(fieldId) && !structure.name.includes(fieldId)` at `infrastructure-assets.ts:1339-1343`) - the exact opposite of the desired behavior.
4. **No panels-vs-swath test exists.** Crops have a pinned swath invariant test (`tests/unit/engine/enh-weather-calibration.test.ts` referenced in `lat.md/weather.md`); structures have none.

## Fixes

- Persist `fieldId` on the energy structure (or resolve it from the `EnergySite` by structure id) and pass per-structure exposure from `createEventSystem`.
- In `applyStructureWeatherDamage`, scale hail damage for structures the same way as assets: `localSeverity = eventId === 'hail' && structureFieldId !== undefined && seed !== undefined ? severity * hailSwathIntensity({ seed, day, fieldId }) : severity`.
- Keep a documented regional path for structures with no field id (buildings), but an energy installation must be field-linked.
- Positive regression: a hail event whose swath misses field A leaves A's solar structure at full condition while field B's in-swath structure is damaged; `get_structure_status` shows different conditions. Negative regression: a derecho (no swath term) damages all structures as today, and the hash is unchanged when no hail is active.
