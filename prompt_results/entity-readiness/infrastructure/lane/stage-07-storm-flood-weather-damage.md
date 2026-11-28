# Stage 07 — Storm, flood and weather damage

Verify the published damage caps, the live event caller and the flood-protection tool's id surface. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Caps | `MAX_STORM_STRUCTURE_DAMAGE_PCT=40` (:101), `MAX_FLOOD_EXPOSURE_DAMAGE_PCT=15` (:104) | source-verified | published |
| Event ids | `STRUCTURE_DAMAGE_EVENT_IDS:92` exported but no caller; live private `STORM_DAMAGE_EVENT_IDS` at events.ts:75 | source-verified | divergent |
| Weather handler | `applyStructureWeatherDamage:751-866` touches assets only with `assetIds` or `fieldId` (:811-818) | source-verified | conditional |
| Live caller | events.ts:623 passes `eventId, severity, clock, seed` only — no ids | source-verified | gap |
| Flood tool | tools/registry/infrastructure.ts:745-748 `knownIds` = structures + machines only | source-verified | gap |

## End-to-end trace

- **Exposed**: `protect_flood_assets` and event system
- **Reachable**: storm path reachable for structures; asset path requires absent ids
- **Executed**: structures and machines damaged; infrastructure assets returned unchanged
- **Effective**: asset condition, storm stamp and NAV do not change on a live event
- **Observable**: no storm stamp for this asset
- **Settled / durable**: no asset write-down
- **Repeatable**: not applicable until caller fixed

## Verdict

Partially functional — damage mechanic exists but has no live asset caller; flood tool rejects asset ids. Finding: LANE-01 (High, open), LANE-02 (Medium, open).
