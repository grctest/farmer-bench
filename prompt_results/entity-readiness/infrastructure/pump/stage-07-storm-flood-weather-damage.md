# Stage 7 — Storm, flood and weather damage

**Stage verdict:** Partial
**Findings:** F-02, F-05
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Damage function/caps | `infrastructure-assets.ts#applyStructureWeatherDamage` | source-verified |
| Caller omits asset ids | `events.ts 818-832` | source-verified |
| Flood exposure live | `events.ts#applyFloodAssetExposure 846-852` | source-verified |
| Flood tool id gate | `tools/registry/infrastructure.ts 745-748` | source-verified |

## Complete trace

- **Exposed:** `applyStructureWeatherDamage` accepts `assetIds`/`fieldId`; `protect_flood_assets` accepts comma ids
- **Reachable:** severity>0 and a seeded storm event
- **Executed:** asset loop skips when no `assetIds` and no `fieldId`; flood path is live but tool rejects pump ids
- **Effective:** no condition/service change from storm; flood can change state only via engine callers
- **Observable:** `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices exist
- **Settled:** write-down uses one condition path when damage is applied
- **Repeatable:** `lastStormDamageEventId` blocks a second hit

## Fix / next step

Pass exposed asset ids/`fieldId` from events.ts; add infrastructure ids to `knownIds` and return `protectedInfrastructureAssetIds`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `events.ts#createEventSystem (assetIds)`, `STRUCTURE_DAMAGE_EVENT_IDS`, `applyStructureWeatherDamage`, `protect_flood_assets`. No dispatcher probe, live provider, `bun test` or full suite was run.
