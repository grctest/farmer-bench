# Gate 2 - Immediate and stateful

Scope: the first effect of each trigger must change persisted
implement/order/field/lot/cooler/safety/liability state, not only a readout.

## `potato_harvester_2row`

| Trigger | First persisted effect | Symbol |
|---|---|---|
| Wrong implement/header (grain header or foreign scoped lifter) | No state change; `IMPLEMENT_INCOMPATIBLE` with reason and `enablingTool` | `machineCapabilityVerdict` (`machine-capability.ts:901-959`), `resolveMachineBinding` (`registry-work-order-activation.ts:1358-1376`) |
| Stony ground lift | Lot `bruisePct` stamped; stone dockage applied to lot quantity/value | `applyHarvestCompletion` bruise stamp (`crop-completion-harvest.ts:1265-1274`), stone dockage (`:911-916`), `harvestToInventory` (`harvest.ts:808`) |
| Early lift before maturity | Grade capped (`US No. 2` after 10 days early, `sample` after 20) and storability cut | `potatoCureOutcome` (`crop-quality.ts:139-203`), `daysBeforeMaturityForStand` (`crop-completion.ts:587`) |
| Late lift / warm soil | Storability falls, 30-day loss rises 1-12% | `potatoCureOutcome` (`crop-quality.ts:151-180`) |
| Blight pressure | `field.cropQuality.blightPressure` written Night, then grade/value haircut at harvest | `agronomy.ts:1541-1570`, `potatoBlightQuality` (`crop-quality.ts:109`), `potatoBlightTimingAdjustment` (`crop-quality.ts:2038`) |
| Frost before lift | Work order refused `FROST_RISK` unless override; override stamps `frostQualityRisk` on the order | `createHarvestWorkOrder` frost gate (`registry-work-order-harvest.ts:506-569`) |
| Breakdown | Machine condition written down, `outOfService`, `readyTick`; paused orders persist | `breakdownHazard` (`machinery.ts:301`), `machinery-system.ts:426`; repair pause/resume list `pausedWorkOrderIdsForMachine` (`machinery-repair.ts:303`) |
| Fire | Condition loss plus `outOfService`/`readyTick`/`workshopJobId`, once-keyed cash loss | `applyMachineFireDamage` (`machinery.ts:2507`), `settleMachineFireLoss` (`machinery-system.ts:1754`) |

## `beet_defoliator_lifter`

| Trigger | First persisted effect | Symbol |
|---|---|---|
| Outside Sep 20-Nov 15 | No order; `OUTSIDE_HARVEST_WINDOW` | `createHarvestWorkOrder` (`registry-work-order-harvest.ts:318-365`) |
| Forecast freeze inside remaining window | No order; `FROST_RISK` with an explicit override path | `forwardHarvestForecastMinC` (`registry-work-order-harvest.ts:208`), `frostHarvestGate` (`weather.ts`) |
| Frost override accepted | `frostOverride` + `frostQualityRisk` persisted on `effectData`; `frostRiskFlag` on field | `registry-work-order-harvest.ts:566-569`, `:605-624` |
| Poor topping / defoliation timing | **No seam.** There is no defoliation operation and no topping grade; the lifter is a single `harvest` implement | `EQUIPMENT_OPERATIONS` (`catalog/equipment.ts:8-30`) has no defoliate; `WORK_ORDER_OPERATIONS` (`work-orders.ts:71`) has none |
| Lift without beet lifter | 6% tare/breakage charge is coded but cannot discriminate: it reads `harvestMachine.equipmentId` (the tractor), never the lifter | `lifterScoped` (`crop-completion-harvest.ts:1278-1281`) - see F-08-04 |
| Warm/wet/frozen clamp | `clampCondition` stamped on lot; Night loss multiplier 1.8/2.4/3 | `store_root_crop` (`storage.ts:2925-3079`), `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`crop-quality.ts:269`), `advanceStoredCropQuality` (`:1482-1486`) |
| Frost-exposed clamp | Lot quantity/value reduced and `storageLossPct` raised; notice persisted | `applyRootFrostExposure` (`crop-quality.ts:483`), caller `agronomy.ts:2202-2210` |
| Breakdown/repair | Same machinery path as potato | `machinery-system.ts:426`, `machinery-repair.ts` |

## `flower_cutter`

| Trigger | First persisted effect | Symbol |
|---|---|---|
| Grain header or non-flower cutter | No state change; `IMPLEMENT_INCOMPATIBLE` | `machine-capability.ts:863-899`, `flowerHarvestHeaderAllowed` (`application-constraints.ts:1472`) |
| Off-window or exhausted cycle | No order at booking (`CROP_NOT_MATURE`), and completion throws if the window closed after booking | `flowerStandHarvestReady` (`phenology.ts:402`), `applyFlowerHarvestCompletion` (`crop-completion.ts:1402-1412`) |
| No serviceable cooler at completion | Order set `queued` with `pausedReason: COOLING_REQUIRED`, notice appended; stand intact | `crop-completion.ts:1459-1491`, `flowerCoolingGate` (`infrastructure-assets.ts:435`) |
| Successful cut | `FL-<orderId>` bunch lot minted; cut counter advanced or stand cleared; cut labour posted | `crop-completion.ts:1591-1643`, `postFlowerCutLabour` (`labor.ts:253`) |
| Hold in cooler | Lot `storageStructureId`, `holdingTempC/RhPct`, stored day stamped | `holdFlowers` (`storage.ts:1758-1849`), `flowerCoolerCapacityGate` (`infrastructure-assets.ts:506`) |
| Cooler fails while holding | Lot stays stamped; Night decay switches to no-cooler conditions | `advanceStoredCropQuality` (`crop-quality.ts:1296-1333`), `flowerLotHoldingFailed` (`infrastructure-assets.ts:554`) |
| Breakdown/fire/spill | Same machinery state writes; spill records `machine.spill` and Night posts cleanup | `recordMachineSpill` (`machinery.ts:2346`), `settleMachineSpills` (`machinery-system.ts:2005`) |

## Gate verdict

**Passes** for the asset-level triggers that exist: every named trigger that
the engine models writes real state (machine condition, order status, field
stand/soil, lot grade/quantity, cooler binding, ledger). **Fails in part** for
the trigger families the engine does not model: beet defoliation/topping timing
and specialist cleaning (F-08-05).
