# Stage 7 — Storm, flood and weather damage (`lane`)

**Verdict: Partially functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: storm helper/cap 40 (`infrastructure-assets.ts:1001-1116`, 104): Pass (helper). Storm caller `events.ts:818-825` omits asset targets; helper skips at 1061-1067: Fail (LANE-01). `STRUCTURE_DAMAGE_EVENT_IDS` (95) uncalled: Fail. Flood `applyFloodAssetExposure` (`events.ts:847`), cap 15: Pass. Protection tool `knownIds` excludes assets (`infrastructure.ts:745-748`): Fail (LANE-03).

**Complete trace**: event-driven (no storm tool) → Night `STORM_DAMAGE_EVENT_IDS` calls helper with `{eventId,severity,clock,seed}` only → asset loop leaves lane untouched → no condition/stamp/NAV write-down → flood night calls `applyFloodAssetExposure`, damaging assets once per event and clearing protection → `protect_flood_assets` refuses asset ids before stamping → notices map to enabling tools but the asset cannot be protected → sandbagging posts 25,000c without a flood → exact symbols as in matrix. No parallel damage book exists; a wired storm feeds the same condition/service gates.

**Findings**: LANE-01 (High), LANE-03 (Medium).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `events.ts#createEventSystem (assetIds)`, `STRUCTURE_DAMAGE_EVENT_IDS`, `applyStructureWeatherDamage`, `protect_flood_assets`. No dispatcher probe, live provider, `bun test` or full suite was run.
