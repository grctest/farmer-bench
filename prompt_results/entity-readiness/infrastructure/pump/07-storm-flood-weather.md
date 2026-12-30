# 7. Storm, flood and weather damage

## Scope

Verify `applyStructureWeatherDamage` caps storm damage at
`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and flood exposure at
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and that
a damaged pump feeds the same condition and service gates rather than a
parallel book.

## Verdict

**Partially functional.** Storm damage is capped at 40% and, once condition
crosses the 20% threshold, the asset is stamped `failed` and feeds the same
service gates (stock-water status, irrigation order gate, NAV). Two defects:
flood exposure can reach 25% because of the runoff bonus (PUMP-08), and the
event pass targets every infrastructure asset farm-wide (PUMP-08).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Storm cap 40% | pass | source-verified | `damagePct = round(min(MAX_STORM_STRUCTURE_DAMAGE_PCT, severity × 40))` (`infrastructure-assets.ts` 1495–1525) |
| Storm event ids | pass | source-verified | `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']` (`infrastructure-assets.ts` 121–127); `events.ts` also applies `STORM_DAMAGE_EVENT_IDS` (`storm`/`wind`) |
| Once per event | pass | source-verified | `asset.lastStormDamageEventId === input.eventId` skips (`infrastructure-assets.ts` 1575); test F-02 pins it |
| Flood cap 15% | **violated** | source-verified | `exposurePctFor` caps at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT + FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` = 15 + 10 = 25 (`infrastructure-assets.ts` 1946–1961, 2050–2080) (PUMP-08) |
| Flood once per event | pass | source-verified | `asset.lastFloodDamageEventId === eventId` skips; protection consumed (`2018–2065`) |
| Failure promotion | pass | source-verified | `failedAssetStamp` stamps `failed` when `conditionPct <= STRUCTURE_FAILED_CONDITION_PCT` (20) (`1478–1493`) |
| Shared condition gate | pass | source-verified | damage writes `conditionPct` on the same asset; stock water reads it immediately via `infrastructureKindFactor`; NAV prices the same field |
| Field scoping | **fail** | source-verified | `events.ts` passes `assetIds = all assets` (`1174–1200`), bypassing `applyStructureWeatherDamage`'s field filter (`1527–1545`), so a storm anywhere hits every pump |
| Pump-anchored weather | pass | source-verified | `applyStructureWeatherDamage` returns `damagedAssetIds`, emits `STRUCTURE_STORM_DAMAGE` notice naming `repair_infrastructure_asset` (1630–1640) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `protect_flood_assets` (protection), `repair_infrastructure_asset` (recovery) | source-verified |
| Exact schema | `protect_flood_assets` admits `assetId`/`asset_id` and infrastructure ids; `events` fire automatically | source-verified |
| Availability predicate | weather events automatic; protection priced (`SANDBAGGING_COST_CENTS` 25,000c) | source-verified |
| Dispatcher | `events` tick system calls `applyStructureWeatherDamage` / `applyFloodAssetExposure` | source-verified |
| Handler | event system (`events.ts` 1174–1228); `registry/infrastructure.ts#protect_flood_assets` (925–1030) | source-verified |
| Engine mutation | `applyStructureWeatherDamage` (1495–1645), `applyFloodAssetExposure` (1946–2098), `protectAssetsFromFlood` (1871–1940) | source-verified |
| Scheduler/Night caller | `events` tick on each phase; flood exposure only on `clock.phase === 'night'` (`events.ts` 1198–1228) | source-verified |
| Persisted state & invariants | `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected*`, `failed`; `assertInfrastructureState` validates | source-verified |
| Observation/alert | `observation.infrastructure.assets` (`conditionPct`, `floodProtected`, `stormDamagePct`), asset watch `stormDamagePct`, `STRUCTURE_STORM_DAMAGE` notice | source-verified |
| Ledger/NAV settlement | condition write-down prices through `infrastructureAssetNavValueCents`; no separate weather ledger | source-verified |
| Exact source symbols | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` | source-verified |

## Notes

- `hail` severity for a field-scoped asset is multiplied by the seeded
  `hailSwathIntensity` when a `seed` is supplied (`1560–1575`), so hail is
  partially field-local; other events use the global severity.
- Because a pump is not needed for baseline service, weather damage to a pump is
  pure loss with no offsetting benefit (PUMP-03).

