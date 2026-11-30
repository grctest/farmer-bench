# Stage 7 — Storm, flood and weather damage (`culvert`)

Verdict **Partially functional**. Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Storm helper/cap | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1001-1116`), cap 40 (104) | Pass (helper) |
| Storm caller | `events.ts:818-825` omits asset targets; helper skips assets at 1061-1067 | Fail (CUL-01) |
| Event authority | `STRUCTURE_DAMAGE_EVENT_IDS` (95) uncalled | Fail |
| Flood | `applyFloodAssetExposure` (`events.ts:847`), cap 15 (107) | Pass |
| Protection tool | `knownIds` excludes assets (`infrastructure.ts:745-748`) | Fail (CUL-03) |

**Complete trace**: no storm tool (event-driven) → Night event system triggers `STORM_DAMAGE_EVENT_IDS`, calls helper with `{eventId,severity,clock,seed}` only → asset loop returns assets untouched → no condition loss, no `lastStormDamageEventId`, no NAV write-down → flood night calls `applyFloodAssetExposure`, which does damage assets once per event id and clears protection → `protect_flood_assets` handler refuses asset ids before stamping → notices `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` map to enabling tools, but the protected asset itself cannot be stamped → sandbagging posts 25,000c when no flood is active → exact symbols as in matrix. No parallel damage book exists.

**Findings**: CUL-01 (High), CUL-03 (Medium).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `events.ts#createEventSystem (assetIds)`, `STRUCTURE_DAMAGE_EVENT_IDS`, `applyStructureWeatherDamage`, `protect_flood_assets`. No dispatcher probe, live provider, `bun test` or full suite was run.
