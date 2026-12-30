# 7. Storm, flood and weather damage

## Scope

Verify `applyStructureWeatherDamage` caps storm damage at `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`
and flood exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and
that damaged generator assets feed the same condition and service gates.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Storm event id list | `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` = `fire`, `hail`, `derecho`, `blizzard`, `winter_storm` | pass | source-verified |
| Storm cap 40 | `#MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`; `applyStructureWeatherDamage` uses `min(40, severity × 40)` for structures and assets | pass | source-verified |
| Flood cap 15 | `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`; `applyFloodAssetExposure` caps base exposure at 15 | pass | source-verified |
| Flood runoff extra capped | `#FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10`; `exposurePctFor` caps at 25 | pass | source-verified |
| Events wires asset ids | `src/farmbench/engine/events.ts` `exposedInfrastructureAssetIds` passed as `assetIds` to `applyStructureWeatherDamage` | pass | source-verified |
| Asset failure threshold on weather | `failedAssetStamp` sets `failed` when condition ≤ `STRUCTURE_FAILED_CONDITION_PCT` (20) | pass | source-verified |
| One charge per event per asset | `lastStormDamageEventId` / `lastFloodDamageEventId` short-circuit | pass | source-verified |
| Damaged generator feeds same gates | condition is read by `generatorInfrastructureFactor` / NAV | pass | source-verified |
| Flood protection respects `throughDay`/year | `applyFloodAssetExposure` uses `asset.floodProtected === true` for assets (machines/structures use `floodProtectionActive`) | **gap** | source-verified |
| Damage notice names damaged ids | `applyStructureWeatherDamage` notice reports counts, not `damagedAssetIds` | minor gap | source-verified |

## End-to-end trace

- **Public tool/action:** storm/flood events are engine-scheduled, not directly invoked. Mitigation
  tools are `protect_flood_assets` (accepts machine, structure and infrastructure ids) and
  `respond_to_incident`.
- **Availability predicate:** events system runs in canonical order after climate; flood asset
  exposure runs only at Night when an overdue open flood incident exists.
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  computes `damagePct = round(min(40, severity × 40))` per asset (hail is additionally swath-scaled),
  subtracts it from `conditionPct`, accumulates `stormDamagePct`, stamps `lastStormDamageEventId`
  and calls `failedAssetStamp`. `#applyFloodAssetExposure` applies up to 15% (25% with runoff), with
  the same stamps and failure promotion.
- **Scheduler/Night caller:** `src/farmbench/engine/events.ts` event system calls
  `applyStructureWeatherDamage` for storm ids and `applyFloodAssetExposure` for the Night flood
  branch. `runTick` executes events after climate.
- **Persisted state and invariants:** `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`,
  `lastFloodDamageEventId`, `failed`, failure date. `assertInfrastructureState` validates bounds.
- **Observation / alert:** `STRUCTURE_STORM_DAMAGE` and `FLOOD_ASSET_DAMAGE` notices name the
  repair tools; `get_infrastructure_status` and `projectAssetWatch` expose the resulting condition,
  `stormDamagePct`, failed state and repair tool.
- **Ledger / NAV settlement:** no direct cash for asset damage. NAV falls via
  `infrastructureAssetNavValueCents` (condition ratio) and a failed asset also takes the repair-cost
  write-down. There is no separate asset resale field, so no readjustment is needed.
- **Repeatability:** one event cannot charge the same asset twice; later years can roll again.

## Defect detail

- **F-GEN-11 (Low):** `applyFloodAssetExposure` reads `const wasProtected = asset.floodProtected === true;`
  for infrastructure assets, while machine and structure branches call
  `floodProtectionActive({protectedFlag, throughDay, stampedYearIndex, yearIndex, day})`. As a
  result an asset's `floodProtectedThroughDay` / `floodProtectedYearIndex` stamps are ignored —
  protection placed earlier is consumed by the first flood night regardless of expiry.
- **Observation gap (F-GEN-13, Low):** the `STRUCTURE_STORM_DAMAGE` notice reports counts but not
  `damagedAssetIds`, so the agent must call `get_infrastructure_status` to learn which generator
  was hit.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass (mitigation tools plus observations) |
| Reachable | pass (non-zero event probability; flood and storms are wired) |
| Executed | pass |
| Effective | pass — condition, failure and NAV all move |
| Observable/recoverable | **partial** — notices lack the damaged asset ids; failure propagated |
| Settled/durable | pass |
| Repeatable/economical | pass (annual event caps) |

## Status

**Fully functional** for the main storm/flood chain, with two low-severity caveats (F-GEN-11 and
the notice id omission).

**Evidence class:** `source-verified`. **Runtime probe:** none.
