# Stage 4 — Per-zone cut counts (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Each zone cut yields a positive count, a unique lot id, and a persisted cut number; per-zone alerts report them.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| harvest fanout | `engine/zone-fanout.ts#planHarvestFanout`, `crop-zones.ts#harvestZone` | source-verified | supported (realism_v1) |
| per-zone cut counter | `engine/crop-zones.ts:1071` `cutsThisYear` | source-verified | supported |
| unique lot / cut number | `crop-completion.ts:1306` `FL-${order.id}` | source-verified | supported |
| no field-rollup collapse | `fieldRollupCropId` (`engine/crop-zones.ts`) | source-verified | supported |
| zone cut alert | `zone-observability.ts:488-490,619-641` | source-verified | **ZO-05 fixed** |

**Trace:** `harvestZone` → fanout → bound cut work orders → completion → per-zone `FL-` lots + `cutsThisYear` → zone alerts. `fieldRollupCropId` preserves distinct zone stands rather than merging them.

**Verdict: supported (ZO-05 resolved; ZO-04 qualifier).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: ZO-05 resolved — per-zone cut/grade/vase observations live. Current symbols: `zoneStandPlanterParity` (0 callers), `zone-observability.ts#cutCount/flowerGrade`, `buildZoneAlerts`, `get_zone_detail`. Historical stage analysis above is retained.
