# 96 Stage 3 — Per-zone planting

| Gate | Evidence |
|---|---|
| Exposed | Zone-scoped `plant_field` (`zoneId`/`zones[]`, `field-work.ts:203-260`) → fan-out in `registry-work-order-planting.ts:1597,1640,1819`. |
| Executed | `parseZoneScope` (`zone-fanout.ts:89`) normalizes scope, unknown id refused; `planPlantFanout` (`:199`) splits per zone; `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269`) binds qualified resources via `maybeActivateCropWorkOrder` callers (`registry-work-orders.ts:2432,2450`). |
| Effective | `plantZone` (`crop-zones.ts:453`) → `validateZonePlant` (`:320`): acre bounds, catalog crop, seed/acre units; flower zones carry catalog cutting plan + per-cut yield division (`:491-492`). `mixedFieldNotice` (`zone-fanout.ts:155`) reports skipped/mixed zones instead of silent partial planting. |
| Scheduler | `runScheduler` (`scheduler/index.ts:678`) executes per-zone orders. |

**Stage verdict: Functional (source).** Planter-parity verification helper exists but is dead (ZO-C, stage 7).
