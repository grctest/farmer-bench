# Gate 1 — Triggerable and reachable

A public tool, work order, Night accrual or persisted-state path reaches each deferral, breakdown and parts delay. Evidence class: **source-verified**; runtime not re-probed.

| Id | Condition | Public trigger | Registry / availability | Engine mutation | Exact symbol |
|---|---|---|---|---|---|
| M-BASE | Healthy machine working an order | `create_work_order`, `activate_work_order` | scheduler tools | engine hours, wear, fuel | `applyMachineWear` |
| M-WEAR | Neglected service | skip service past 100 h / 500 km | any active order | condition down, `engineHours` up, odometer up | `machineHoursUntilService`, `machineServiceOverdue` |
| M-BREAK | Breakdown | forced by neglect/cold/wet work | active order | `outOfService`, `readyTick`, order pause | `breakdownHazard`, `rollBreakdown`, `machineBreakdownProbability` |
| M-GROUND | Grounded (condition < 40) | continued work | activation and dispatch | pause with `MACHINE_GROUNDED` notice | `machineGrounded`, `machineWorkRateFactor` |
| M-DRY | Fuel exhausted | active order burning to reserve | fuel regime machine | tank at 5 L floor, order paused | `fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L` |
| M-COLD | Cold start / exposure | freezing-season work or storage | fuel-regime machine | cold risk pct, exposure condition loss | `coldStartFailureRisk`, `machineColdExposureLossPct` |
| M-PARTS | Parts delay | `manage_shop order`, then open a job | shop tool | parts line with arrival day | `orderParts`, `onHandParts` |
| M-DOWN | Downtime | `repair_machine` or `openRepairJob` | machinery tools | `outOfService`, `readyTick`, `repairTimeDays` | `repairDowntimeDays`, `readyTickAfterDays` |
| M-DEBT | Deferred upkeep | skip upkeep items; Night observer | `applyUpkeepDeferredAccrual` from finance Night | programs funds markers + repairs/cash posting | `upkeepDeferredAccrualTickKey` |
| M-CAP | Shared capacity loss | one machine down | scheduler | `capacityResourcesForState` drops a slot | `capacityResourcesForState`, `DEFAULT_CAPACITY_RESOURCES` |
| M-RESUME | Repair resume | `repair_machine` on a machine with paused orders | machinery tool | `repairResumeWorkOrderIds` | `pausedWorkOrderIdsForMachine` |
| M-LAY | Lay-up | `lay_up_machine`, `unlay_machine` | machinery-logistics | `laidUp`, `layUpYearIndex` | `machineLaidUpForYear` |
| M-SALE | Replacement / sale | `sell_machine`, `list_machine_auction`, `settle_machine_auction` | machinery / auction tools | resale quote, listing, removal | `machineSaleQuoteCents`, `auctionSettlement` |
| M-COLL | Collateral | `pledge_collateral` on a machine id | finance tool | pledge marker | `lienSaleGuard` |

All triggers are registered tools or the Night machinery/finance passes. No scenario depends on a helper without a caller.

## Reachability check of the named tools

`repair_machine`, `repair_structure`, `schedule_maintenance`, `manage_shop`, `calibrate_equipment`, `lay_up_machine`, `unlay_machine`, `sell_machine`, `buy_machine`, `lease_machine`, `hire_contractor`, the auction tools and `pledge_collateral` all resolve to registered entries in `src/farmbench/tools/registry/` (machinery.ts, machinery-repair.ts, machinery-logistics.ts, machinery-auction.ts, shop.ts, machinery/hire-contractor.ts, finance-credit.ts).
