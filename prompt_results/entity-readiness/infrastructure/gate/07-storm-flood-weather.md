# 7. Storm, flood and weather damage

## Scope

Verify `applyStructureWeatherDamage` caps storm damage at
`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and flood exposure at
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and that
a damaged gate feeds the same condition and service gates rather than a
parallel book.

## Verdict

**Partially functional.** Storm damage is capped at 40, reaches infrastructure
assets via the `assetIds` list that `events.ts` now supplies, is charged at
most once per event per asset, and writes the same `conditionPct` the
inspection/repair/NAV gates read. Flood exposure caps the base at 15 but adds a
persisted drainage-runoff bonus up to 10, so an unprotected asset can lose up
to 25 per flood night (GATE-16 — see findings: this is the same cap question
the audit asks; recorded as a Low/Medium caveat). Cold-store protection
(`COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5`) applies to cold-store structures,
not gates.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Storm cap 40 | pass | source-verified | `damagePct = round(min(40, severity × 40))` (`infrastructure-assets.ts` 1516–1522, 1573–1579) |
| Event coverage | pass | source-verified | `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']`; `events.ts` damage loop accepts those OR `STORM_DAMAGE_EVENT_IDS` (which adds `storm`, `wind`) at 1180–1194 |
| Gate receives storm damage | pass | source-verified | `events.ts` builds `exposedInfrastructureAssetIds` from all assets at 1180–1182 and passes `assetIds` to `applyStructureWeatherDamage` at 1189–1195 |
| Per-event once | pass | source-verified | `asset.lastStormDamageEventId === input.eventId` guard at 1545–1560 |
| Hail swath localisation | pass | source-verified | `hailSwathIntensity({ seed, day, fieldId })` for field-scoped assets at 1555–1567 |
| Failure promotion at ≤20 | pass | source-verified | `failedAssetStamp` sets `failed` + dates when `conditionPct <= STRUCTURE_FAILED_CONDITION_PCT` (`infrastructure-assets.ts` 1474–1493) |
| Same condition state | pass | source-verified | writes `extendedSystems.infrastructure.assets[i].conditionPct` and `stormDamagePct`, then `applyInfrastructureServiceDerates` (1614) |
| Flood base cap 15 | pass | source-verified | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`; `damagePct = round(min(15, severity × 15))` at 1951–1956 |
| Flood damages a gate | pass | source-verified | `applyFloodAssetExposure` maps every unprotected asset, subtracting `exposurePctFor(asset.fieldId)` at 2070–2095 |
| Flood effective cap can exceed 15 | **partial** | source-verified | `exposurePctFor` allows `15 + floodRunoffExposureBonusPct` up to `MAX_FLOOD_EXPOSURE_DAMAGE_PCT + FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` = 25 (1964–1969; constant at 136) |
| Flood protection | pass | source-verified | `protect_flood_assets` admits infrastructure asset ids (`registry/infrastructure.ts:946–1035`); `protectAssetsFromFlood` stamps `floodProtected` and returns `protectedInfrastructureAssetIds`; a protected gate is skipped and its stamp consumed |
| Cold-store factor | pass (not gate) | source-verified | `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` applied only to `structure.coldStore === true` (2005–2030) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `protect_flood_assets` (`action: 'protect_flood_assets'`, domain `operations`, phase `M/A/E`, order ~59.9) accepts `assetId` (comma-separated machine/structure/infrastructure ids) and `payForSandbags` | source-verified |
| Exact schema | hand-written closed `{ assetId, payForSandbags? }`; infrastructure ids are admitted in the known-id set (`registry/infrastructure.ts` 956–962) | source-verified |
| Availability predicate | phase `M/A/E`; `NO_FLOOD` refusal (with `payForSandbags: true` hint) when no active/forecast flood and no sandbag payment; `UNKNOWN_ASSET` for unknown ids | source-verified |
| Dispatcher | normal path; sandbagging posts 25,000c when no flood is active | source-verified |
| Handler | `applyStructureWeatherDamage` called by `events.ts` (1189–1195); `applyFloodAssetExposure` called in `events.ts` night branch (1208–1220) | source-verified |
| Engine mutation | lowers `conditionPct`, accumulates `stormDamagePct`, stamps `lastStormDamageEventId`/`lastFloodDamageEventId`, promotes to `failed` when crossing 20, re-runs `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | `events` tick system; flood exposure runs only in `clock.phase === 'night'` with an active flood event and an open flood incident | source-verified |
| Persisted state & invariants | `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected*`, `lastStormDamageDay`; checked by `assertInfrastructureState` (bounds 0–100) | source-verified |
| Observation/alert | `observation.infrastructure.assets` shows condition/failed/floodProtected*; `STRUCTURE_STORM_DAMAGE` and `FLOOD_ASSET_DAMAGE` notices with `enablingTool` (`repair_structure`/`repair_infrastructure_asset`, `protect_flood_assets`) | source-verified |
| Ledger/NAV settlement | no cash on damage; NAV condition write-down via `infrastructureAssetNavValueCents`; `writeDownCents` return covers structures only — asset damage is reflected when NAV reprices | source-verified |
| Exact source symbols | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` | source-verified |

## Notes

- The storm damage cap is strict; flood exposure can reach 25 when the field
  carries persisted drainage runoff stamps. That is documented as a separate
  `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`, but the prompt's "15 cap" is the base.
- `applyStructureWeatherDamage` returns `writeDownCents` from structures only;
  asset damage does not double-post and is realized only through the NAV
  condition price, so there is no parallel book.

