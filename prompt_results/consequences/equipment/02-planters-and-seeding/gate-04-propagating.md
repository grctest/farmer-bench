# Gate 4 - Propagating

Does failure reach tractor, seed supply, field zones, stand, later operations, workers,
contractors and shared capacity through real callers?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `activate_work_order`, `repair_machine`, `hire_contractor`, `order_input` **[source-verified]** |
| Registration/availability predicate | `machineCapabilityVerdict`; `capacityResourcesForState`; `operatorQualifiedForOperation` |
| Handler | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `tools/registry/machinery-repair.ts#repairToolEntries` |
| Engine mutation | `engine/machinery-system.ts` pause/resume; `engine/scheduler/index.ts#advanceWorkOrder`; `engine/crop-completion.ts#applyPlantCompletion`; `engine/input-market.ts#consumeSeedInventoryForPlantOrder` |
| Scheduler/Night caller | `engine/scheduler/index.ts#createSchedulerSystem`; `engine/machinery-system.ts#completeReadyRepairs`; `engine/labor-system.ts#runNightDomainPasses` |
| Persisted state | `workOrders[].status/pausedReason`, machine `outOfService`/`readyTick`/`repairResumeWorkOrderIds`, field stand and zone stands, inventory lots, `paddock`/pasture coupling |
| Observation/alert | paused-order alert naming `repair_machine` and `activate_work_order`; `MACHINE_GROUNDED`; `SERVICE_DUE`; `SEED_INVENTORY_SHORTAGE` |
| Recovery action | repair, service, recalibrate, refuel, replant, buy seed, reassign worker |
| Buyer/disposal gate | harvested lot grade/price; machine sale |
| Ledger/NAV settlement | repair/fuel/seed postings shared with the whole farm; growing-crop NAV |
| Exact source symbol | `engine/machinery-system.ts#createMachinerySystem` (paired-unit pause); `engine/scheduler/capacity.ts#capacityResourcesForState` |
| Evidence class | source-verified |

## Propagation paths

| Source failure | Reaches | How (caller chain) |
|---|---|---|
| Planter breakdown | order, tractor slot, operator, shared machine capacity | `brokenUnit` checks both `order.machineId` and `workingMachineId`; `pauseWorkOrder(..., 'machine breakdown')`; `capacityResourcesForState` counts only serviceable machines |
| Tractor breakdown | planter order | same paired-unit check; a healthy planter cannot keep a broken tractor working |
| Planter grounded (<40) | binding and capacity | `machineGrounded` in `machineCapabilityVerdict` and `resolveFleetBinding`; grounded machines are subtracted from capacity |
| Planter service overdue | binding | `DUE_SERVICE` from verdict and fleet binding; `schedule_maintenance` is the enabling tool |
| Laid-up planter | binding | `MACHINE_LAID_UP`; the lay-up also removes the machine from the serviceable fleet |
| Thin/failed stand | seed supply, cash, later operations, field history | `REPLANT_REQUIRED` with `replantEconomics`; replant creates a new order that consumes new seed and charges again; failed zones stay identifiable |
| Wet planting | field compaction -> later yields | `applyPlantCompletion` writes `field.compaction`; `soilGradingQualityFactor` reads it; deep compaction carries 0.9/year |
| Tender contamination | weed seedbank -> later weed pressure | `tenderCleanoutVerified: false` adds 0.05 to `weedSeedbank` |
| Contractor planting booking | cash, standing, shared contractor pool | booking reserves crew-days; a drill/plant booking settles only against a completed `plant_field` order with the same `bookingId`, otherwise it defers three times and is forfeited |
| Worker fatigue/injury | order availability | `operatorQualifiedForOperation`, `workerWithinDailyShiftCap`, activation refusals |

## Gate-specific proof

- Paired-unit gating is explicit: either half of a tractor/planter pair breaking pauses the
  order (lines in `nextWorkOrders` of `createMachinerySystem`).
- Shared capacity is state-derived: a grounded or laid-up planter is removed from the
  machine-slot count, so one broken planter shrinks the whole farm's schedulable capacity.
- Repair resumption is persisted and bounded: `repairResumeWorkOrderIds` is rewritten on
  every repair and consumed once by `completeReadyRepairs`.
- Not propagated: seed-lot contamination to any buyer/exit (no consumer of
  `seedLotExitGate`), machine spills to soil/water (no producer of `MachineSpillState`), and
  row-unit/meter/hydraulic failures (machine-level roll only).

**Verdict: Partially functional.** Capacity, order, stand, seed and worker propagation is
real; contamination, machine-spill and component-level propagation is absent.
