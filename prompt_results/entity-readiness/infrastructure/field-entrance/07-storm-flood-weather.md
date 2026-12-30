# 7. Storm, flood and weather damage

## Scope

Verify `applyStructureWeatherDamage` caps storm damage at
`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and flood exposure at
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and that
a damaged field_entrance feeds the same condition and service gates rather than
a parallel book.

## Verdict

**Functional with documentation drift.** Storm damage is capped at 40% per
event, flood base exposure at 15%, both write the same `conditionPct` and
`failed` fields used by the block/service/NAV paths, both are idempotent per
event id, and `protect_flood_assets` protects infrastructure asset ids. One
nuance: the flood path can add up to `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10`
when drainage runoff stamps are present, so a `field_entrance` can lose 25%
even though the published cap constant is 15% (FE-16). A storm-only write-down
notice quotes structure loss only (FE-13).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Storm cap | pass | source-verified | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts` 130); `damagePct = round(min(40, severity × 40))` in `applyStructureWeatherDamage` (1516–1523 and asset branch ~1560–1580) |
| Event id set | pass | source-verified | `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']` (121–127); `events.ts` 1181–1200 applies damage for those ids (plus `STORM_DAMAGE_EVENT_IDS`) |
| Asset targeting | pass | source-verified | `events.ts` builds `exposedInfrastructureAssetIds` from the whole inventory and passes `assetIds` into `applyStructureWeatherDamage`; field_entrance assets are included |
| Per-event idempotency | pass | source-verified | `asset.lastStormDamageEventId === eventId` skipped; `lastFloodDamageEventId` likewise |
| Flood cap (base) | pass | source-verified | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (133); `damagePct = round(min(15, max(0, severity) × 15))` in `applyFloodAssetExposure` (1949–1957) |
| Flood runoff bonus | drift | source-verified | `exposurePctFor` adds `floodRunoffExposureBonusPct` (≤ 10) and caps at 25 (1957–1962); `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` documented separately; FE-16 |
| Shared condition/gate | pass | source-verified | both writers mutate `asset.conditionPct`; `failedAssetStamp` sets `failed` once condition ≤ `STRUCTURE_FAILED_CONDITION_PCT` (20); `applyInfrastructureServiceDerates` re-derives the field service factor |
| Failure stamp | pass | source-verified | `failedAssetStamp` (1474–1493) stamps `failed`, `failedYearIndex`, `failedDay`; never rewrites an existing failure |
| Flood protection | pass | source-verified | `protect_flood_assets` (`registry/infrastructure.ts` 923–1015) admits infrastructure asset ids, posts `SANDBAGGING_COST_CENTS` only when no flood window, returns `protectedInfrastructureAssetIds`; `applyFloodAssetExposure` skips protected; `applyFloodAssetExposure` clears the stamp after use |
| Cold-store protection | not this kind | source-verified | `COLD_STORE_FLOOD_PROTECTION_FACTOR` applies only to `structure.coldStore`; a field_entrance has no cold-store branch |
| Notice write-down | drift | source-verified | `STRUCTURE_STORM_DAMAGE` message quotes `writeDownCents` (structure resale loss only), not the asset NAV loss (FE-13) |
| Observability | pass | source-verified | `stormDamagePct`, `floodProtected`, `floodProtectedThroughDay`, `cause` on assets; `FLOOD_ASSET_DAMAGE` / `STRUCTURE_STORM_DAMAGE` notices |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Event caller | `events.ts` 1110–1225: on triggered damage events, passes `assetIds` to `applyStructureWeatherDamage`; on flood-night with an overdue open flood incident, calls `applyFloodAssetExposure` |
| Engine mutation | `applyStructureWeatherDamage` (1495–1634) and `applyFloodAssetExposure` (1940–2150): decrement `conditionPct`, accumulate `stormDamagePct`, stamp `failed` via `failedAssetStamp`, re-derive service derates |
| Persisted state & invariants | `conditionPct`, `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected*`, `failed*`; bounded by `assertInfrastructureState` (condition 0–100, failed date pair) |
| Observation/alert | `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices; `get_infrastructure_status` includes `failed`; observation asset watch includes `stormDamagePct`, `floodExposed`, `condition` |
| Ledger/NAV | no cash except optional sandbagging; NAV write-down flows through `infrastructureAssetNavValueCents` condition/failed term (stage 09) |
| Exact source symbols | `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `failedAssetStamp`, `protectAssetsFromFlood` | source-verified |

## Notes

- `applyStructureWeatherDamage` also damages `state.structures`; the
  `writeDownCents` return and notice count both, but the cents figure is
  structure-only (FE-13).
- The flood exposure path is gated to the Night phase and an open, overdue
  flood incident in `events.ts`; storm damage is not phase-gated in the same
  way.
- Storm damage uses a hail-swath multiplier only for `hail` events with a field
  scope and seed (`hailSwathIntensity`), so a hail hit on a field_entrance can
  be less than the global severity.
- A failed field_entrance damaged by weather still clears only through
  `repair_infrastructure_asset` / the construct claim; weather damage never
  heals.

## Evidence class

`source-verified`. No runtime probe was run.
