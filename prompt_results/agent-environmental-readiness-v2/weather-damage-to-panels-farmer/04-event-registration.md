# Stage 4 — Event registration

Question: do extremes register as damaging events?

## What works

- **source-verified** `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS`
  is `['fire', 'hail', 'derecho', 'blizzard', 'winter_storm']`; `STORM_DAMAGE_EVENT_IDS`
  adds `wind` and the storm-outage ids. `src/farmbench/engine/events.ts#createEventSystem`
  applies `applyStructureWeatherDamage` once per triggered event, so each listed hazard
  writes condition and resale value.
- **source-verified** flood exposure is separate and night-only:
  `applyFloodAssetExposure` damages machines and structures once per event id, with the
  cold-store factor (`COLD_STORE_FLOOD_DAMAGE_FACTOR` 0.5) and protection factor
  (`COLD_STORE_FLOOD_PROTECTION_FACTOR` 0.5) applied to `coldStore` structures.
- **source-verified** storm and grid-outage events also open incidents and cut power
  (`reportStormGridOutage`), so a storm has continuity and repair consequences.

## Gaps

- **source-verified** fire is double-counted: `burnedStructures` applies a targeted
  condition burn at `events.ts:1054-1062`, and the same `fire` event is in
  `STRUCTURE_DAMAGE_EVENT_IDS`, so `applyStructureWeatherDamage` (up to 40% condition) runs
  again at `events.js:1189`. The prompt's "[High] fire still double-damages structures" is
  confirmed in source.
- `applyStructureWeatherDamage` with no `structureIds`/`fieldId` damages *every*
  structure on the farm, including distant barns, for a single localized event.

## Fix

- Remove `'fire'` from `STRUCTURE_DAMAGE_EVENT_IDS` in
  `src/farmbench/engine/infrastructure-assets.ts` (the targeted burn already owns fire), or
  skip the generic pass when `burnedStructures` is non-empty in `createEventSystem`.
- Scope the generic pass to structures exposed by the event (e.g., field-linked ids plus
  infrastructure asset ids) as the `structureIds` argument already supports.
