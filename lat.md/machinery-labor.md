# Machinery, labor, and stores

Equipment wear, fuel, crew, upkeep, storage, and input purchasing constrain what the farm can execute.

These systems feed the scheduler with real capacity and costs every tick. See [[scheduler#Capacity]] for how capacity is consumed and [[finance#Ledger]] for how costs post.

## Machinery wear

Machines accumulate hours, lose condition, break down, and need service or repair.

[[src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS]] sets service cadence, and [[src/farmbench/engine/machinery.ts#applyMachineWear]] updates condition. [[src/farmbench/engine/machinery.ts#breakdownHazard]] and [[src/farmbench/engine/machinery.ts#rollBreakdown]] model failures, while [[src/farmbench/engine/machinery.ts#repairMachine]] returns units to service. [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] runs the per-tick fleet pass.

## Fuel and logistics

Fuel burn, bulk discounts, tank reserves, and delivery costs shape operating expense.

[[src/farmbench/engine/machinery.ts#machineFuelBurnL]] computes burn per operation and [[src/farmbench/engine/machinery.ts#defaultFuelCapacityL]] sizes tanks. [[src/farmbench/engine/machinery.ts#fuelBulkDiscountRate]] prices bulk buys, and [[src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L]] keeps a safety floor. [[src/farmbench/engine/storage-logistics.ts]] covers bin prep and spoilage logistics.

## Labor

Workers carry skills, schedules, injuries, and pay that gate assignment. One-off chores include ditch/noxious-weed mowing and lane/culvert checks through `assign_task` in [[src/farmbench/tools/registry/labor.ts]].

[[src/farmbench/engine/labor.ts#WorkerState]] is the worker record, and [[src/farmbench/engine/labor.ts#updateWorkerDay]] advances fatigue and pay. [[src/farmbench/engine/labor.ts#settleWorkerPay]] and [[src/farmbench/engine/labor.ts#workerAvailable]] gate availability, while [[src/farmbench/engine/labor-system.ts#createLaborSystem]] runs the daily crew pass.

## Hiring, morale, and comp

Hiring markets, onboarding ramps, morale, training, and workers' compensation set crew quality and risk.

[[src/farmbench/engine/labour-management.ts#hireMarketCandidate]] draws candidates and [[src/farmbench/engine/labour-management.ts#resignationRisk]] models attrition. [[src/farmbench/engine/labour-management.ts#moraleBand]] and [[src/farmbench/engine/labour-management.ts#trainWorker]] drive retention and skill, while [[src/farmbench/engine/labour-management.ts#workersCompClaimCents]] prices injury claims.

## Inputs and upkeep

Input prices respond to macro signals, supplier shocks, and bulk purchasing, while upkeep accrues against assets.

[[src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents]] and [[src/farmbench/engine/input-market.ts#supplierOrderFill]] price and fill orders. [[src/farmbench/engine/upkeep.ts#overheadReserveHours]] reserves labor for upkeep, and [[src/farmbench/engine/upkeep.ts#UPKEEP_CATEGORIES]] names the tracked categories. Inputs are bounded by [[src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS]] and exposed to [[src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY]] and [[src/farmbench/engine/input-market.ts#SUPPLIER_STRIKE_PROBABILITY]]; seed orders pay [[src/farmbench/engine/input-market.ts#seedOrderDepositCents]] and check refuge via [[src/farmbench/engine/input-market.ts#seedOrderRefugeCheck]]. Upkeep accrues as [[src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints]] with [[src/farmbench/engine/upkeep.ts#assetDebtHaircutPct]] haircutting neglected assets.

## Acquisition and auctions

Machines can be bought, sold, leased, or hired out, with auction and financing paths.

[[src/farmbench/engine/equipment-acquisition.ts#buyMachine]] and [[src/farmbench/engine/equipment-acquisition.ts#sellMachine]] move ownership, while [[src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents]] prices leasing. [[src/farmbench/engine/machinery.ts#auctionSettlement]] settles auctions, and [[src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE]] signals seasonal lay-up.
