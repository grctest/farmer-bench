# Stage 07 — Storm, flood and weather damage

**Verdict: Not functional for this asset kind (LANE-01/LANE-02).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Caps 40% storm / 15% flood | `infrastructure-assets.ts:101,104,751-866,1142-1290` | Live caps; assets damaged only with `assetIds` (`811-818`) | S |
| Live storm caller | `engine/events.ts:609-623` | No `assetIds`/`fieldId` → assets unchanged | S |
| Flood exposure | `events.ts:624-644`, flood incident opened at `552-570` | `applyFloodAssetExposure` damages exposed assets including lanes | S |
| Flood protection | `infrastructure.ts:745-756` | `knownIds` excludes infrastructure assets → lane id `UNKNOWN_ASSET` | S |
| `STRUCTURE_DAMAGE_EVENT_IDS` | `infrastructure-assets.ts:92-98` | No caller; live private set differs (`events.ts:74-77`) | S |

## Complete trace

- **Tool / handler**: `protect_flood_assets` (`infrastructure.ts:727-813`).
- **Engine mutation**: storm skips assets; flood live; service derates reapplied.
- **Night caller**: `events.ts#createEventSystem`.
- **Observation / alert**: `FLOOD_ASSET_DAMAGE` names exposed assets; storm notice never names a lane on the live path.
- **Fix LANE-01**: pass `assetIds` from `events.ts:611-616`; **LANE-02**: extend `knownIds` at `infrastructure.ts:745-748`.
- **Evidence class**: S; no runtime probe.
