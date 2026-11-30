# Stage 3 — Per-zone planting (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Zone-scoped planting parses scope, fans out plant work orders, and validates acre/seed units.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| scope parsing / fanout | `engine/zone-fanout.ts#parseZoneScope`, `planPlantFanout` | source-verified | supported (realism_v1) |
| work-order binding | `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | source-verified | supported |
| validation | `engine/crop-zones.ts#validateZonePlant` | source-verified | supported |
| mixed-zone notice | `engine/zone-fanout.ts#mixedFieldNotice` | source-verified | supported |
| scheduler | `engine/scheduler/index.ts#runScheduler` | source-verified | supported |

**Trace:** `plantZone` → `parseZoneScope` → `planPlantFanout` → bound work orders → scheduler → `applyCropWorkOrderCompletion` → per-zone stand → observation. Flower crops are valid zone crops (`crop-zones.ts` flowerCycle).

**Verdict: supported (ZO-04 reachability qualifier).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `zoneStandPlanterParity` (0 callers), `zone-observability.ts#cutCount/flowerGrade`, `buildZoneAlerts`, `get_zone_detail`. Historical stage analysis above is retained.
