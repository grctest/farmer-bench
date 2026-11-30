# Stage 02 — Per-zone planting and identity

**Stage verdict:** Planting fan-out and crop identity live; no flower-specific crew/cut operation (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `parseZoneScope`, `plantZone`, `planPlantFanout`, `validateZonePlant` | `zone-fanout.ts`, `crop-zones.ts`, `crop-zone-commit.ts:210-322` | source-verified |
| Seed lot / crop identity passed per zone | `crop-zone-commit.ts:250-309` (`seedLotId`, `cropId`) | source-verified |
| Wrong crop / missing lot rejected specifically | `crop-zones.ts#validateZonePlant`; handler error codes | source-verified |
| `applyZoneDECommit`/`isZoneDEOp` persist per zone | `crop-zone-commit.ts#applyZoneDECommit`, `#writeZones` | source-verified |
| Flower-cut operation / crew binding | none in `scheduler/work-orders.ts`/`index.ts` | **F-08** — source-verified |

**Trace:** `TOOL_REGISTRY` → zone-scoped plant work order → `applyZoneDECommit` (plant) → `plantZone` → `writeZones` → `FieldState.zones[].cropStand`. `priorHistory` is forwarded to `plantZone` from `zone.priorCropHistory` (`:256-258,300-302`).

**Findings:** [F-08](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`. No dispatcher probe, live provider, `bun test` or full suite was run.
