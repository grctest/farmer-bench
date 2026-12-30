# 3 — Per-zone planting

## Scope

`plantZone` through `parseZoneScope`, `planPlantFanout`, and `bindRunnableCropWorkOrder`; verify `validateZonePlant`, acre bounds, seed/acre units, and `mixedFieldNotice` handling when zones disagree.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening; `F-001` two 20-ac zones, no crop ids |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only |

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Zone-scoped plant | `plant_field` with `zoneId` / `zones[]` / `zoneIds[]` (alias `zone_id`, `zone_ids`, `zone_acres`; `acres` optional) | order ~? `TOOL_REGISTRY` field-work group; phase `M/A/E`; schemas include zone keys (`input-schema-fallbacks.ts`) | `createPlantingWorkOrder` → `createZonedPlantingWorkOrder` | `parseZoneScope` → `planPlantFanout` → `validateZonePlant`; `createOperationWorkOrder` + `maybeActivateCropWorkOrder(..., {requireRunnable:true})` | on completion `runScheduler` → `applyZoneCompletion` / `applyZoneDECommit` → `plantZone` | zone stand (`cropStand`, `plantingDay/Year`, `standStatus:'active'`) persisted; `assertFieldZones` + `flowerCutLedgerError` at tick | `plant_field` result includes `zoneResults` lines; skips head-line in a `MIXED_FIELD_USE_ZONE_TOOL` notice (whole-field scope only) | seed expense debited `seed` / credited cash or inventory once; NAV growing crop via `zoneCropValues` | `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (1861), `src/farmbench/engine/zone-fanout.ts#parseZoneScope` (82), `#planPlantFanout` (192), `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (264), `src/farmbench/engine/crop-zones.ts#plantZone` (503), `#validateZonePlant` (343) | source-verified |
| Zone acre truth | `zoneAcres` || explicit `acres` on zone call | as above | `resolveZoneRequest` / `parseZoneScope` | persisted zone acres win; differing explicit acres echoed as `ignoredArgs`; sums > field.acres → `CAPACITY_EXCEEDED` | — | `createZonedPlantingWorkOrder` validates `acres` against booked zone acres | `validateZonePlant` rejects `zoneAcres` mismatch > 0.01 (`VALIDATION_ERROR`) | — | — | `registry-work-order-zones.ts#resolveZoneRequest`, `crop-zones.ts#validateZonePlant` (line 355) | source-verified |
| Seed units / population | `seedUnits` / `seed_units`; `populationFactor` ignored (derived) | as above | `createZonedPlantingWorkOrder` | `effectivePlantingSeedRate` (cut_flowers = 45,000 seeds/ac from catalog); integer seedUnits; `seedPopulationOutcome` rejects < 20% target | — | `populationFactor` persisted on zone; `validateZonePlant` bounds 0.2..1.5 | `populationFactor` in `ignoredArgs` | seed cost from `provisionalCropSeedCostCents`; seed inventory consumed | `registry-work-order-planting.ts` (~2060–2145), `crop-zones.ts#validateZonePlant` | source-verified |
| Trait / frost / plant-back gates | planter args | as above | `createZonedPlantingWorkOrder` / `validateZonePlant` | `plantBackUntil*`, `frostGate`, `cold_seedbed` warning; zone `PLANT_BACK_BLOCKED` | — | `validateZonePlant` returns coded error or warnings | warnings echoed | — | `crop-zones.ts#validateZonePlant` | source-verified |
| Bind runnable | `activate_work_order`; automatic via `maybeActivateCropWorkOrder` | `TOOL_REGISTRY` | `bindRunnableCropWorkOrder` | picks free serviceable machine/operator, else `QUEUED` with `enablingTool: activate_work_order` | `runScheduler` executes bound order | work order status persisted | result `workOrderStatus`, `enablingTool` | seed cost only posted when bound (`markPlantingSeedSettled`) | `registry-work-order-zones.ts#bindRunnableCropWorkOrder` (264), `registry-work-orders.ts#maybeActivateCropWorkOrder` (2987) | source-verified |
| Whole-field fan-out | `plant_field` on heterogeneous field | as above | `createZonedPlantingWorkOrder` | `parseZoneScope` whole mode → `planPlantFanout` all zones | as above | books plantable zones; unready skips | `MIXED_FIELD_USE_ZONE_TOOL` notice with `headlineSkips` | — | `zone-fanout.ts#mixedFieldNotice` (148) | source-verified |
| Cropping-acre guard | — | — | — | `rejectOversizedCroppingOrder` / `zonesWithinCroppingAcres` exist in `zone-fanout.ts` | — | — | — | — | `zone-fanout.ts#rejectOversizedCroppingOrder` (33), `#zonesWithinCroppingAcres` (56) — **never passed by the zoned plant/harvest callers** | source-verified |

## Result

**Partially functional.** The per-zone planting loop is wired end-to-end: `parseZoneScope` resolves ids from persisted geometry, `planPlantFanout` runs `validateZonePlant` per zone, the order is created with the correct zone acres, `bindRunnableCropWorkOrder` binds qualified resources or queues, and the D/E commit calls `plantZone` with the catalog cutting plan so a zoned flower stand gets its flower cut ledger. Seed rates, 20% minimum population, plant-back and cold-seedbed warnings are enforced.

Defects: (1) the land-enterprise cropping-acre guard is never invoked by the callers (FZ-12); (2) `zoneStandPlanterParity` has no live caller (FZ-04); (3) a plan-supplied zone `cropId` is validated and then dropped (FZ-11). No runtime probe was performed.
