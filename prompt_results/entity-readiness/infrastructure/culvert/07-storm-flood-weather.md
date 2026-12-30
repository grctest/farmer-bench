# 7. Storm, flood and weather damage

## Scope

Verify `applyStructureWeatherDamage` caps storm damage at
`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and flood exposure at
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and that
a damaged culvert feeds the same condition and service gates rather than a
parallel book.

## Verdict

**Functional.** Storm and flood damage both reach the culvert through the same
condition/`failed`/service-gate path, with the published 40% and 15% caps (plus
a bounded 10-point runoff bonus), and the failures feed the same
`failedInfrastructureKinds` / `infrastructureBlocksField` / NAV authorities.
The storm notice's monetary write-down only counts structures
(CULVERT-11).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Storm event ids | pass | source-verified | `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']` (`infrastructure-assets.ts` 121–127); events loop also includes `STORM_DAMAGE_EVENT_IDS` (`events.ts` 429–432: storm, derecho, hail, blizzard, winter_storm, wind) |
| Event caller passes assets | pass | source-verified | `events.ts` ~1185–1194 maps all infrastructure asset ids into `assetIds` for `applyStructureWeatherDamage` |
| Storm cap | pass | source-verified | `damagePct = min(MAX_STORM_STRUCTURE_DAMAGE_PCT, severity × 40)` (`infrastructure-assets.ts` ~1515); severity clamped to `[0,1]`; severity 0 is a strict no-op |
| Per-asset storm write | pass | source-verified | condition −= damagePct (round, floor 0); `stormDamagePct` accumulates via `accumulatedStormDamagePct`; `failedAssetStamp` marks `failed` at ≤ 20; runs `applyInfrastructureServiceDerates` |
| Hail swath | pass | source-verified | hail-tagged assets with a `fieldId` and a seed scale severity by `hailSwathIntensity` |
| Event idempotency | pass | source-verified | `lastStormDamageEventId === eventId` skips a repeat; storm damage does not double-apply |
| Flood cap | pass | source-verified | `applyFloodAssetExposure` (1940–2168): `damagePct = min(MAX_FLOOD_EXPOSURE_DAMAGE_PCT, severity × 15)`; per-event idempotency via `lastFloodDamageEventId` |
| Runoff bonus cap | pass | source-verified | `exposurePctFor` caps at 15 + 10 = 25 (`FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`), reading persisted runoff stamps (`floodRunoffExposureBonusPct` 3053–3067) |
| Flood protection | pass | source-verified | `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds`; `protectAssetsFromFlood` stamps the asset; the mark is consumed by the next flood night |
| Same condition/service gates | pass | source-verified | both writers mutate `extendedSystems.infrastructure.assets` and call `applyInfrastructureServiceDerates`; no parallel condition book |
| Notice write-down accuracy | **fail** | source-verified | `writeDownCents` sums structures only; the notice quotes it alongside the damaged asset count (CULVERT-11) |
| Flood notice | pass | source-verified | `FLOOD_ASSET_DAMAGE` notice names `protect_flood_assets` |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `protect_flood_assets` (`action: 'protect_flood_assets'`, phase `M/A/E`, order 60); storm/flood damage is applied by the `events` tick system | source-verified |
| Exact schema | `protect_flood_assets`: hand-written `{ type:'object', additionalProperties:false, properties:{ assetId:{type:'string'}, payForSandbags:{type:'boolean'} }, required? }`; assetId is comma-separated machine/structure/asset ids | source-verified |
| Availability predicate | phase M/A/E; requires an active/forecast flood or `payForSandbags: true` (else `NO_FLOOD` + 25,000c price); unknown ids → `UNKNOWN_ASSET` | source-verified |
| Handler | `protect_flood_assets` (923–1031) validates ids against structures/machines/infrastructure assets, posts the sandbag fee only when no flood window, calls `protectAssetsFromFlood` | source-verified |
| Engine mutation | `applyStructureWeatherDamage` (1495–1642) + `applyFloodAssetExposure` (1940–2168) | source-verified |
| Scheduler/Night caller | events system (`events.ts#createEventsSystem`) on event trigger; Night flood exposure when a flood event is active and an open flood incident exists | source-verified |
| Persisted state & invariants | `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `lastFloodDamageYearIndex`, `floodProtected`, `failed`; `assertInfrastructureState` bounds condition and the failure date pair | source-verified |
| Observation/alert | `STRUCTURE_STORM_DAMAGE` and `FLOOD_ASSET_DAMAGE` notices; `get_infrastructure_status` and `assetWatch` show the lowered condition / failed state; `assetWatch` `floodExposed` | source-verified |
| Ledger/NAV | no direct cash; NAV falls through `infrastructureAssetNavValueCents` (condition × basis, minus repair cost when failed) | source-verified |
| Exact source symbols | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `floodRunoffExposureBonusPct` | source-verified |

## Notes

- `events.ts` passes **every** infrastructure asset id for storm damage, so a
  field-local event (other than hail's swath scaling) damages all registered
  assets. This is conservative and not flagged as a defect here; it is
  disclosed for completeness.
- `applyFloodAssetExposure` uses `eventId = flood:<year>` by default from the
  events caller (the active flood event id), so each flood event can charge an
  asset once.
- `applyStructureWeatherDamage` remains the single authority for the structure
  condition/resale write (`applyStructureConditionWrite`); infrastructure assets
  are condition-only and priced through `infrastructureAssetNavValueCents`
  inside the `structures` NAV bucket — one write-down path, no parallel book.
