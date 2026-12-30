# 7. Storm, flood and weather damage

## Scope

Verify `applyStructureWeatherDamage` caps storm damage at
`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and flood exposure at
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and that
a damaged fence feeds the same condition and service gates rather than a
parallel book.

## Verdict

**Partially functional.** A storm lowers the fence's persisted `conditionPct`
(40-point cap), accumulates `stormDamagePct`, stamps `lastStormDamageEventId`
so one event charges once, and promotes the asset to `failed` once condition
≤ 20 — the same `conditionPct`/`failed` fields the inspection, theft and pasture
gates read. Flood exposure charges `unprotected` assets on an overdue flood
night and is cleared by `protect_flood_assets`. Two scope defects: the storm
pass hands *every* infrastructure asset to `applyStructureWeatherDamage`
(`assetIds` = all assets), so a fire/hail/blizzard hits every fence regardless
of field or location; and the flood cap is 15 + up to 10 runoff bonus = 25 for
an asset tied to a field with persisted runoff stamps, not the published 15
(FENCE-10).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Event ids | pass | source-verified | `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']` (`infrastructure-assets.ts` 121–129); `events.ts` also accepts `STORM_DAMAGE_EVENT_IDS` (wind + outages, `events.ts` 429–433) |
| Storm cap | pass | source-verified | `damagePct = round(min(MAX_STORM_STRUCTURE_DAMAGE_PCT, severity × 40))` (`infrastructure-assets.ts` 1510–1516) |
| Per-event once | pass | source-verified | `lastStormDamageEventId === eventId` skips re-damage; `accumulatedStormDamagePct` keeps the running stamp |
| Failure promotion | pass | source-verified | `failedAssetStamp` sets `failed`/`failedYearIndex`/`failedDay` at `conditionPct ≤ 20` |
| Fence is targeted | **over-broad** | source-verified | `events.ts` 1178–1195 builds `exposedInfrastructureAssetIds` from every asset and passes it as `assetIds`; a fire in the barn damages every fence (FENCE-10) |
| Flood cap | **exceeds 15** | source-verified | `applyFloodAssetExposure` `exposurePctFor` caps at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT + FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` = 25 (`infrastructure-assets.ts` 1945–1950, 3053–3069) (FENCE-10) |
| Flood protection | pass | source-verified | `protect_flood_assets` accepts infrastructure asset ids and echoes `protectedInfrastructureAssetIds` (`registry/infrastructure.ts` 925–1034; `protectAssetsFromFlood` 1865–1938) |
| Same gates | pass | source-verified | `applyStructureWeatherDamage` and `applyFloodAssetExposure` mutate the same `conditionPct`/`failed` fields and call `applyInfrastructureServiceDerates`; no parallel ledger |
| Service derate consumed | partial | source-verified | persisted `field.infrastructureServiceFactor` has no reader (FENCE-07); the live consumers are `theftExposureFactor` and `failedInfrastructureKinds` |
| NAV | pass | source-verified | `infrastructureAssetNavValueCents` condition-prices the damaged asset; no second pricing path |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | passive (events tick); `protect_flood_assets` (`operations`, M/A/E, order 60); `get_infrastructure_status` reads the result | source-verified |
| Exact schema | protect: `{ assetId: string (comma-separated), payForSandbags: boolean }`; flood protection stamps `floodProtected`, `floodProtectedThroughDay`, `floodProtectedYearIndex` | source-verified |
| Availability predicate | events tick every phase; protect requires an active/forecast flood or `payForSandbags: true` (25,000c `SANDBAGGING_COST_CENTS`) | source-verified |
| Dispatcher | `protect_flood_assets` -> handler validates every id against machines/structures/infrastructure assets before stamping | source-verified |
| Handler | `registry/infrastructure.ts` 925–1034 | source-verified |
| Engine mutation | `applyStructureWeatherDamage` (1495–1641) on storm events; `applyFloodAssetExposure` (1940–2168) on a Night with an open flood incident; `protectAssetsFromFlood` (1865–1938) | source-verified |
| Scheduler/Night caller | `events.ts` system (`runTick` slot `events`) calls the two damage functions; flood exposure only when `clock.phase === 'night'` and an open `flood` incident exists (`events.ts` 1210–1226) | source-verified |
| Persisted state & invariants | `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `failed`, `floodProtected*`; `assertInfrastructureState` bounds condition and failure-date pairing | source-verified |
| Observation/alert | `STRUCTURE_STORM_DAMAGE` notice (`enablingTool` maps to `repair_structure`), `FLOOD_ASSET_DAMAGE` notice (`protect_flood_assets`); `assetWatch` publishes `floodExposed`, `stormDamagePct`, `repairCostCents` | source-verified |
| Ledger/NAV settlement | no cash on damage; NAV drops once via condition × basis and the `failed` write-down; protection costs 25,000c when paid outside a flood window | source-verified |
| Exact source symbols | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` | source-verified |

## Notes

- `STRUCTURE_STORM_DAMAGE`'s message names both `repair_structure` and
  `repair_infrastructure_asset`, but the notice-to-tool map resolves the code to
  `repair_structure` only. See FENCE-12.
- Hail applies a per-field swath multiplier only when the asset has a `fieldId`;
  an unscoped fence takes the full severity.
