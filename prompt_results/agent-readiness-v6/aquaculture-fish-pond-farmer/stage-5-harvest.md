# Stage 5 - Harvest

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `create_fish_harvest_work_order`, `harvest_fish_pond`,
`activate_work_order`, `start_work_order`. Engine:
`createFishHarvestWorkOrder` (763-804), `harvestFishPond` (1284-1446),
scheduler settlement (`src/farmbench/engine/scheduler/index.ts:2596-2605`).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry each for `create_fish_harvest_work_order` (phase `M/A/E`) and `harvest_fish_pond` (phase `M/A/E`) | `crop-animal-expansion.ts:511-579` | source-verified |
| Reachable | Pass | booking requires a known pond with a field (`UNKNOWN_FIELD` names `build_fish_pond`); id `WO-FISH-<pond>-<year>-<day>` is unique against existing orders | `animal-enterprises.ts:768-780` | source-verified |
| Reachable | Pass | the order is a normal `harvest` order with `effectData {kind: 'harvest_crop', cropId: 'fish'}` and plan `areaRateAcH = acres`, `timeHours = acres` | `animal-enterprises.ts:781-796` | source-verified |
| Reachable | Pass | activation binds a machine and operator through `activate_work_order`, which runs the machine-capability verdict; the fleet must hold some `harvest` capability (`NO_CAPABLE_EQUIPMENT` otherwise) | `src/farmbench/tools/registry-work-order-activation.ts:938-960`; `src/farmbench/engine/scheduler/machine-capability.ts:340-360` | source-verified |
| Reachable | Pass | a harvest with no `workOrderId` books the order and returns `QUEUED` with `enablingTool: activate_work_order`; with a worker list that is empty it returns `NO_CREW` naming `hire_worker` | `crop-animal-expansion.ts:589-628` | source-verified |
| Executed | Pass | `harvestFishPond` requires a stocked pond, in-season day, an existing order whose `operation` is `harvest`, whose `fieldId` is the pond field and whose status is `active`; otherwise `WORK_ORDER_REQUIRED` / `WORK_ORDER_NOT_ACTIVE` (enabling `activate_work_order`) | `animal-enterprises.ts:1290-1324` | source-verified |
| Effective | Pass | quantity = `round(fingerlings x 1.5 lb x min(1, growthDays/120))`; `NOT_READY` at zero growth; `NO_SURVIVORS` at zero lb | `animal-enterprises.ts:1325-1335` | source-verified |
| Effective | Pass | grade = `fishGrade(health)` (A >= 85, B >= 70, C below), capped down to B/C when immature | `animal-enterprises.ts:142-145,365-372,1336-1346` | source-verified |
| Effective | Pass | lot value = lb x 500 c/lb x grade multiplier (A 1.1, B 1.0, C 0.85); lot id `FISH-<pond>-<year>-<day>` unique against inventory | `animal-enterprises.ts:64,108-114,1347-1355` | source-verified |
| Effective | Pass | pond reset clears stocking, growth, health, survival, care, water, ration, oxygen, disease, condition, aeration, treatment, worst-death and maturity fields, keeps the reusable structure and writes `residueLb`; restocking is then possible | `animal-enterprises.ts:1380-1445` | source-verified |
| Executed | Partial | `harvestFishPond` marks the order `complete` directly instead of via `completeWorkOrder`, so `machineId`/`operatorId` stay bound and `lastMachineId` is never set (AQ-05) | `animal-enterprises.ts:1356-1358`; `src/farmbench/engine/scheduler/work-orders.ts:1482-1492` | source-verified |
| Executed | Partial | the scheduler progresses the fish harvest order by hours and coverage and completes it, but deliberately skips crop settlement for fish (`isFishHarvest`), so the order can complete without harvesting the pond; the pond tool then refuses the completed order as not active (AQ-01) | `src/farmbench/engine/scheduler/index.ts:2596-2605`; `src/farmbench/engine/scheduler/work-orders.ts:1148-1190` | source-verified |
| Observable | Pass | success returns lb, work-order id and `enablingTool: sell_fish`; failures return specific codes | `crop-animal-expansion.ts:635-652` | source-verified |
| Recoverable | Pass | a refused harvest leaves the pond, order and inventory untouched | `animal-enterprises.ts:1284-1324` | source-verified |

## Notes

- An early harvest is legal and pays proportionally less with a lower grade;
  only zero growth is refused.
- No harvest was executed; the order-completion race is proven from source
  paths, not observed at runtime.
