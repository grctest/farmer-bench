# Stage 07 — Storm, flood and weather damage

**Verdict: Not functional for this asset kind (INF-01/INF-02, plus published-set drift).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `applyStructureWeatherDamage` caps storm at `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, flood at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` | `infrastructure-assets.ts:101,104,751-866,1142-1290` | Caps present and asset damage supported **only when `input.assetIds` is supplied** | S |
| Damaged ditch feeds same condition/service gates | `infrastructure-assets.ts:810-831` sets `conditionPct`/`stormDamagePct`, then `applyInfrastructureServiceDerates` at `836` | Works when caller passes `assetIds` | S |
| Live caller applies storm damage to assets | `engine/events.ts:609-623` passes `{eventId, severity, clock, seed}` with **no `assetIds` or `fieldId`** | At `infrastructure-assets.ts:811-818`, `assetIds === undefined && fieldId === undefined` → returns every asset unchanged → live storm never damages the ditch | S |
| Flood exposure | `events.ts:624-644` calls `applyFloodAssetExposure` when an active flood has an open incident; flood events open incidents at `events.ts:552-570` | Flood damage to exposed assets is live | S |
| Flood protection for the ditch | `tools/registry/infrastructure.ts#protect_flood_assets:745-756` builds `knownIds` only from structures and machines | A ditch id returns `UNKNOWN_ASSET`; `protectAssetsFromFlood` (`infrastructure-assets.ts:1070-1135`) can stamp it but is unreachable for it | S |
| `STRUCTURE_DAMAGE_EVENT_IDS` | `infrastructure-assets.ts:92-98` (`fire,hail,derecho,blizzard,winter_storm`) | Exported constant has **no live caller**; live set is private `STORM_DAMAGE_EVENT_IDS` at `events.ts:74-77` (`storm,derecho,hail,blizzard,winter_storm,wind`) | S |

## Complete trace

- **Tool / handler**: `protect_flood_assets` (`infrastructure.ts:727-813`) — restricted ids; `get_structure_status` (structure-only).
- **Engine mutation**: storm path unreachable for assets from the live caller; flood path reachable.
- **Scheduler / Night caller**: `events.ts#createEventSystem` triggered-event loop.
- **Persisted state / invariants**: `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected` stamps.
- **Observation / alert**: `STRUCTURE_STORM_DAMAGE` notice (`infrastructure-assets.ts:847-860`) never lists the ditch on the live path; `FLOOD_ASSET_DAMAGE` notice (`1272-1286`) does.
- **Fix INF-01**: pass `assetIds` (all infrastructure asset ids matching the event's affected fields, or all assets when no field scoping) at `events.ts:611-616`.
- **Fix INF-02**: include `state.extendedSystems?.infrastructure?.assets.map(a=>a.id)` in `knownIds` at `infrastructure.ts:745-748`.
- **Evidence class**: S; no runtime probe.
