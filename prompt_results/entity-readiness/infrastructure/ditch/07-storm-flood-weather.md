# 7. Storm, flood and weather damage

## Scope

`applyStructureWeatherDamage` must cap storm damage at
`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and raw flood exposure at
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and a
damaged ditch must feed the same condition/service/NAV gates — no parallel
book.

## Verdict

**Passes** the mechanic; one reporting defect (the alert's write-down figure
excludes asset loss, [DITCH-10](findings-and-fixes.md)) and one
documentation note (`FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` allows a total of
25 points after failed-drainage runoff).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Event set wired | pass | source-verified | `STRUCTURE_DAMAGE_EVENT_IDS` = fire, hail, derecho, blizzard, winter_storm (`infrastructure-assets.ts` 121–127) |
| `engine/events.ts` passes `assetIds` | pass | source-verified | `events.ts` 1180–1197 collects every asset id and calls `applyStructureWeatherDamage` |
| Storm cap 40 | pass | source-verified | `damagePct = round(min(MAX_STORM_STRUCTURE_DAMAGE_PCT, severity × 40))` (1509–1513); severity clamped [0,1] |
| Per-event idempotency | pass | source-verified | `lastStormDamageEventId === input.eventId` skip (1570) |
| Hail swath | pass | source-verified | `hailSwathIntensity` only for `hail` with a field-bound asset (1562–1572) |
| Failure promotion | pass | source-verified | `failedAssetStamp(asset, conditionPct, clock)` sets `failed` when condition ≤ 20 (1475–1487) |
| Services follow | pass | source-verified | returned state goes through `applyInfrastructureServiceDerates`; block/derate/NAV all read the same asset |
| Accumulated damage stamp | pass | source-verified | `accumulatedStormDamagePct` accumulates but is bounded by actual lost condition |
| Raw flood cap 15 | pass | source-verified | `applyFloodAssetExposure` (1929+) `damagePct = round(min(15, severity × 15))` |
| Runoff bonus | note | source-verified | `exposurePctFor` adds `floodRunoffExposureBonusPct` (≤ 10) → max 25 for a failed drainage stamp; documented constant `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` |
| Flood protection consumed | pass | source-verified | protected assets are cleared from the flag and skip damage; `protect_flood_assets` accepts infrastructure ids and echoes `protectedInfrastructureAssetIds`; `protect_flood_assets` schema is `assetId` (CSV) + `payForSandbags` |
| Cold-store factor | pass (out of ditch scope) | source-verified | `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5` applied to structures marked `coldStore`; a ditch is not a cold store |
| Reporting | **fail (low)** | source-verified | `writeDownCents` only counts `state.structures`; notice text says "0c write-down" when only assets were hit — DITCH-10 |
| No parallel book | pass | source-verified | conditionPct and `failed` are the only writes; NAV reads them |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Trigger | `engine/events.ts` event loop (triggered weather events) → `applyStructureWeatherDamage`; Night flood with an open flood incident → `applyFloodAssetExposure` | source-verified |
| Engine | `engine/infrastructure-assets.ts#applyStructureWeatherDamage` (1495–1645), `#applyFloodAssetExposure` (1929–2140) | source-verified |
| Mutation | conditionPct − damagePct (floor 0), `stormDamagePct` accumulated, `lastStormDamageEventId`, `lastFloodDamageEventId`, `lastFloodDamageYearIndex`, `cause`, `failedAssetStamp` | source-verified |
| Service gate | `applyInfrastructureServiceDerates`; `infrastructureBlocksField` reads `failed`; NAV reads condition/failed | source-verified |
| Persisted state & invariants | `assertInfrastructureState` validates condition/failed date; flooded states keep `lastFloodDamageEventId` so a replay is a no-op | source-verified |
| Observation/alert | `STRUCTURE_STORM_DAMAGE` notice (with counts + repair tools); `FLOOD_ASSET_DAMAGE`; `assetWatch.stormDamagePct`; `get_structure_status/floodProtected` | source-verified |
| Ledger/NAV | no cash; NAV moves through `infrastructureAssetNavValueCents` (condition × basis) and the structure resale write-down path (`applyStructureConditionWrite`) for structures | source-verified |
| Exact source symbols | `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`, `STRUCTURE_DAMAGE_EVENT_IDS`, `failedAssetStamp`, `accumulatedStormDamagePct` | source-verified |

## Worked arithmetic (source-derived)

- A ditch at condition 100 hit by a severity-1 storm: `damagePct = 40` →
  condition 60; not failed (>20); NAV = `round(100,000 × 0.60) = 60,000`
  (a 40,000c write-down) — unless it was flood-damaged further.
- The same ditch hit again by the same `eventId` is unchanged (idempotent).
- A ditch at condition 25 hit by severity 1 → condition 0 → `failed:true`,
  `failedYearIndex`/`failedDay` stamped; `infrastructureBlocksField` true.

## Evidence class

`source-verified`. No runtime probe was run.

