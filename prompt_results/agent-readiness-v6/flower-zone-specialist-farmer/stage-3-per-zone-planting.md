# Stage 3 — Per-zone planting

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `plantZone` through `parseZoneScope`, `planPlantFanout` and `bindRunnableCropWorkOrder`; acre bounds, seed/acre units, and `mixedFieldNotice` when zones disagree.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | zone scope args `zoneId`/`zones[]`/`zoneIds` on the five field-work verbs in `src/farmbench/tools/registry/field-work.ts:205-264` | source-verified |
| Reachable | Yes | `src/farmbench/engine/zone-fanout.ts#parseZoneScope` (line 89) accepts absent keys as whole-field; unknown ids return `ZONE_NOT_FOUND` | source-verified |
| Executed | Yes | `src/farmbench/engine/crop-zones.ts#plantZone` (line 466) after `validateZonePlant` (line 322); work order binds via `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (line 269) | source-verified |
| Effective | Yes | flower cutting plan is created and yield potential divided by cuts (`crop-zones.ts:510-546`) | source-verified |
| Observable/recoverable | Yes | `planPlantFanout` (line 199) splits plantable vs skipped zones; `mixedFieldNotice` (line 155) head-lines skips so a partial fan-out is never silent | source-verified |
| Settled/durable | Yes | stand persisted on the zone; invariants validate the zone shape | source-verified |
| Repeatable/economical | Yes | per-zone `ZONE_OCCUPIED` never blocks a neighbour zone | source-verified |

## Stage trace

- Tool/schema: `plant_field` with optional `zoneId` or `zones[]` (`field-work.ts:225-264`).
- Registration/availability: `TOOL_REGISTRY` → `availableToolsForState`.
- Handler: `field-work.ts` zone branch → `parseZoneScope` → `planPlantFanout` → `bindRunnableCropWorkOrder`.
- Engine mutation: `plantZone` writes `cropStand`, `standStatus: 'active'`, planting day/year, population and optional seed-lot/sku ids.
- Scheduler/Night caller: `src/farmbench/engine/scheduler/index.ts#runScheduler` settles the queued order; D/E completion reaches `plantZone` through `src/farmbench/engine/crop-zone-commit.ts:349` (replant at 300).
- Persisted state/invariants: `flowerCutting` on the stand (`src/farmbench/engine/flower-contract.ts#FlowerCuttingState`).
- Observation/alert: fan-out notice `MIXED_FIELD_USE_ZONE_TOOL`.
- Ledger/NAV: seed expense posts once when the queued order first binds (`lat.md/scheduler.md`, source-verified path `runScheduler`).

## Notes

For flower crop ids the completion path passes `cuttingPlan: catalogCrop.cutting` and a bunch yield unit (`crop-zone-commit.ts:321-327` and `370-376`). `validateZonePlant` is the per-zone acre/seed gate and `mixedFieldNotice` is a notice, not a refusal, so heterogeneous zones are reported rather than silently collapsed.

**Result: functional.**
