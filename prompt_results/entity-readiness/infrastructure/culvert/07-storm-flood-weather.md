# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | no tool publishes an override; severity is event-derived |
| Reachable | PASS | `events` tick system passes all infrastructure asset ids to storm damage; flood applies on active + open-incident nights |
| Executed | PASS | `applyStructureWeatherDamage` and `applyFloodAssetExposure` mutate the culvert's condition |
| Effective | PASS | storm cap 40%, flood cap 15% (+≤10 runoff), same condition/failed/service gates, NAV write-down |
| Observable and recoverable | PASS | `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`, `get_structure_status`, `get_infrastructure_status`, `protect_flood_assets` |
| Settled and durable | PASS | per-event stamps prevent double charging; service derates and NAV recomputed |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** `protect_flood_assets` / `protect_flood_assets` (`tools/registry/infrastructure.ts`, order 60) has a closed schema with `assetId` (comma-separated ids, includes infrastructure ids in `knownIds`) and `payForSandbags`; `asset_id` alias is admitted. `get_structure_status` and `get_infrastructure_status` expose storm/flood stamps.
- **Registration and availability predicate.** `events.ts` is a fixed tick slot (`CANONICAL_SYSTEM_ORDER`), no availability predicate. Flood protection requires a flood window or `payForSandbags:true` with `SANDBAGGING_COST_CENTS = 25_000`.
- **Handler.** `events.ts:1177-1202` builds `exposedInfrastructureAssetIds` from the inventory and calls `applyStructureWeatherDamage` for events in `STORM_DAMAGE_EVENT_IDS` or `STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']`; `events.ts:1203-1223` calls `applyFloodAssetExposure` when an active `flood` event and an open flood incident exist.
- **Engine mutation.** `applyStructureWeatherDamage` clamps severity to [0,1], `damagePct = round(min(40, severity×40))`, lowers both structure and asset condition, accumulates `stormDamagePct`, stamps `lastStormDamageEventId`, and calls `failedAssetStamp` when condition ≤ 20. `applyFloodAssetExposure` uses `damagePct = round(min(15, severity×15))` with `exposurePctFor = min(15+10, damagePct + runoff bonus)`, stamps `lastFloodDamageEventId = event.id`, clears protection on consumption, and calls `failedAssetStamp`. Both call `applyInfrastructureServiceDerates`.
- **Scheduler/Night caller.** `events` tick system; Night flood branch only. No duplicate charge because of the per-event stamps.
- **Persisted state and invariants.** `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `lastFloodDamageYearIndex`, `floodProtected*` and `conditionPct` persist; `assertInfrastructureState` validates the inventory.
- **Observation/alert.** `STRUCTURE_STORM_DAMAGE` names damaged asset count and repair tool; `FLOOD_ASSET_DAMAGE` names `protect_flood_assets`; `observe-alerts.ts` maps both codes to enabling tools.
- **Ledger/NAV settlement.** Damage writes condition and (for structures) resale; infrastructure NAV reads condition via `infrastructureAssetNavValueCents`, so one write-down. Sandbagging posts one `repairs`/`cash` entry.
- **Exact symbols.** `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`, `failedAssetStamp`, `protectAssetsFromFlood`.

## Entity-specific checks

- Storm damage cap `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts:123,1329-1334` and asset path `:1392-1397`). **source-verified**
- Flood exposure cap `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` with `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` (`infrastructure-assets.ts:126,129,1753-1764`). **source-verified**
- `STRUCTURE_DAMAGE_EVENT_IDS` is wired in `events.ts#applyEventEffects` (`events.ts:1183-1195`); asset ids are passed, so the culvert is damaged through the same condition path, not a parallel book. **source-verified**
- All event ids in `events.json` have non-zero annual probability (committed catalog; `lat.md/environmental-systems.md`), so the gates are reachable in a season in principle — no runtime claim. **committed-artifact**
- `protect_flood_assets` description understates the accepted asset set (machines/structures) although the handler admits infrastructure ids; recorded as low-severity doc drift CU-PROTECT-FLOOD-DOC-DRIFT. **source-verified**

## Findings

- [CU-PROTECT-FLOOD-DOC-DRIFT](findings-and-fixes.md#cu-protect-flood-doc-drift) (Low).

Back to the [pack index](README.md).
