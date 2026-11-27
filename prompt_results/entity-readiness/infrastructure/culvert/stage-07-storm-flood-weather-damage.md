# Stage 07 — Storm, flood and weather damage

**Verdict: Not functional for this asset kind (CUL-01/CUL-02).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Caps 40% storm, 15% flood | `infrastructure-assets.ts:101,104,751-866,1142-1290` | Present; assets damaged only if `input.assetIds` supplied (`811-818`) | S |
| Live storm caller | `engine/events.ts:609-623` | Passes no `assetIds`/`fieldId` → every asset returned unchanged at `infrastructure-assets.ts:811-818` | S |
| Flood damage | `events.ts:624-644` + flood incident opened at `552-570` | `applyFloodAssetExposure` damages exposed assets incl. culverts | S |
| Flood protection | `tools/registry/infrastructure.ts:745-756` | `knownIds` only structures/machines → culvert id rejected `UNKNOWN_ASSET` before `protectAssetsFromFlood` (`802`) | S |
| `STRUCTURE_DAMAGE_EVENT_IDS` | `infrastructure-assets.ts:92-98` | No live caller; live private set `events.ts:74-77` differs | S |

## Complete trace

- **Tool / handler**: `protect_flood_assets` (`infrastructure.ts:727-813`); storm has no tool caller.
- **Engine mutation**: storm path skips assets; flood path live; service derates reapplied on both.
- **Night caller**: `events.ts#createEventSystem`.
- **Observation / alert**: `STRUCTURE_STORM_DAMAGE` (`infrastructure-assets.ts:847-860`) never names the culvert on the live path; `FLOOD_ASSET_DAMAGE` does.
- **Fix CUL-01**: pass `assetIds` from `events.ts:611-616` for exposed infrastructure assets and use the published event-id set.
- **Fix CUL-02**: add infrastructure asset ids to `knownIds` at `infrastructure.ts:745-748`.
- **Evidence class**: S; no runtime probe.
