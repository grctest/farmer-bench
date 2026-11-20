# Machinery, labor, and stores

Equipment wear, fuel, crew, upkeep, storage, and input purchasing constrain what the farm can execute.

These systems feed the scheduler with real capacity and costs every tick. See [[scheduler#Capacity]] for how capacity is consumed and [[finance#Ledger]] for how costs post.

## Machinery wear

Machines accumulate hours, lose condition, break down, and need service or repair.

[[src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS]] sets service cadence, and [[src/farmbench/engine/machinery.ts#applyMachineWear]] updates condition. [[src/farmbench/engine/machinery.ts#breakdownHazard]] and [[src/farmbench/engine/machinery.ts#rollBreakdown]] model failures, while [[src/farmbench/engine/machinery.ts#repairMachine]] returns units to service. [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] runs the per-tick fleet pass. Wear also tracks distance via [[src/farmbench/engine/machinery.ts#recordMachineDistanceKm]] and [[src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM]], and [[src/farmbench/engine/machinery.ts#combineRotorLossPct]] plus [[src/farmbench/engine/machinery.ts#crackedGrainDockPct]] convert setup into harvest loss. Repairs price [[src/farmbench/engine/machinery.ts#repairQuoteCents]], [[src/farmbench/engine/machinery.ts#repairPartsDelayDays]] and [[src/farmbench/engine/machinery.ts#repairDowntimeDays]], while [[src/farmbench/engine/machinery.ts#machineGrounded]] and [[src/farmbench/engine/machinery.ts#coldStartFailureRisk]] gate availability. Calibrated NASS wage + benefits, bin capital cost, LP drying fuel, 80,000-lb GVW, spring frost axle limits and the 150-air-mile CDL exemption are in [[src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY]] via [[src/farmbench/engine/calibrated-livestock.ts#loadedWageCentsPerHour]] and [[src/farmbench/engine/calibrated-livestock.ts#axleLimitLb]].

## Fuel and logistics

Fuel burn, bulk discounts, tank reserves, and delivery costs shape operating expense.

[[src/farmbench/engine/machinery.ts#machineFuelBurnL]] computes burn per operation and [[src/farmbench/engine/machinery.ts#defaultFuelCapacityL]] sizes tanks. [[src/farmbench/engine/machinery.ts#fuelBulkDiscountRate]] prices bulk buys, and [[src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L]] keeps a safety floor. [[src/farmbench/engine/storage-logistics.ts]] covers bin prep and spoilage logistics. [[src/farmbench/engine/machinery.ts#FUEL_BULK_DISCOUNT_TIERS]] and [[src/farmbench/engine/machinery.ts#fuelDeliveryCostCents]] price delivered fuel, [[src/farmbench/engine/machinery.ts#refuelTank]] fills the [[src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L]] yard tank, and [[src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct]] charges weight.

## Labor

Workers carry skills, schedules, injuries, and pay that gate assignment. One-off chores include ditch/noxious-weed mowing and lane/culvert checks through `assign_task` in [[src/farmbench/tools/registry/labor.ts]].

[[src/farmbench/engine/labor.ts#WorkerState]] is the worker record, and [[src/farmbench/engine/labor.ts#updateWorkerDay]] advances fatigue and pay. [[src/farmbench/engine/labor.ts#settleWorkerPay]] and [[src/farmbench/engine/labor.ts#workerAvailable]] gate availability, while [[src/farmbench/engine/labor-system.ts#createLaborSystem]] runs the daily crew pass. A fresh farm with no employed hands gets a `crewHint` pointing at `hire_worker` from [[src/farmbench/engine/observe.ts#buildObservation]], and labor-tool rejections name the enabling tool.

## Hiring, morale, and comp

Hiring markets, onboarding ramps, morale, training, and workers' compensation set crew quality and risk.

[[src/farmbench/engine/labour-management.ts#hireMarketCandidate]] draws candidates and [[src/farmbench/engine/labour-management.ts#resignationRisk]] models attrition. [[src/farmbench/engine/labour-management.ts#moraleBand]] and [[src/farmbench/engine/labour-management.ts#trainWorker]] drive retention and skill, while [[src/farmbench/engine/labour-management.ts#workersCompClaimCents]] prices injury claims. Hiring depth comes from [[src/farmbench/engine/labour-management.ts#hireMarketPoolSize]] and [[src/farmbench/engine/labour-management.ts#hireSurgeMultiplier]]; new workers ramp over [[src/farmbench/engine/labour-ramp.ts#onboardingRampDays]], payroll is bounded by [[src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS]] and [[src/farmbench/engine/labour-management.ts#payrollPenaltyCents]], and [[src/farmbench/engine/labour-management.ts#workersCompPremiumCents]] prices cover. [[src/farmbench/engine/labour-management.ts#resolveNightEmergency]] and [[src/farmbench/engine/labour-management.ts#setLabourReserve]] handle after-hours coverage.

## Inputs and upkeep

Input prices respond to macro signals, supplier shocks, and bulk purchasing, while upkeep accrues against assets.

[[src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents]] and [[src/farmbench/engine/input-market.ts#supplierOrderFill]] price and fill orders. [[src/farmbench/engine/upkeep.ts#overheadReserveHours]] reserves labor for upkeep, and [[src/farmbench/engine/upkeep.ts#UPKEEP_CATEGORIES]] names the tracked categories. Inputs are bounded by [[src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS]] and exposed to [[src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY]] and [[src/farmbench/engine/input-market.ts#SUPPLIER_STRIKE_PROBABILITY]]; seed orders pay [[src/farmbench/engine/input-market.ts#seedOrderDepositCents]] and check refuge via [[src/farmbench/engine/input-market.ts#seedOrderRefugeCheck]]. Upkeep accrues as [[src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints]] with [[src/farmbench/engine/upkeep.ts#assetDebtHaircutPct]] haircutting neglected assets. Debt accrues at [[src/farmbench/engine/upkeep.ts#UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK]] and is split by [[src/farmbench/engine/upkeep.ts#upkeepDebtByCategory]]; [[src/farmbench/engine/upkeep.ts#deferUpkeepItem]] and [[src/farmbench/engine/upkeep.ts#completeUpkeepItem]] move items, [[src/farmbench/engine/upkeep.ts#dueWindowOpen]] gates timing, and [[src/farmbench/engine/upkeep.ts#deferralTradeoff]] prices postponement. Overhead reserving uses [[src/farmbench/engine/upkeep.ts#OVERHEAD_BASE_HOURS_PER_WORKER]], [[src/farmbench/engine/upkeep.ts#OVERHEAD_HOURS_PER_ASSET]], and [[src/farmbench/engine/upkeep.ts#OVERHEAD_HOURS_PER_HEAD]].

## Acquisition and auctions

Machines can be bought, sold, leased, or hired out, with auction and financing paths.

[[src/farmbench/engine/equipment-acquisition.ts#buyMachine]] and [[src/farmbench/engine/equipment-acquisition.ts#sellMachine]] move ownership, while [[src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents]] prices leasing. [[src/farmbench/engine/machinery.ts#auctionSettlement]] settles auctions, and [[src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE]] signals seasonal lay-up. Auction outcomes depend on [[src/farmbench/engine/machinery.ts#machineAgeYears]], [[src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION]] and [[src/farmbench/engine/machinery.ts#AUCTION_COMMISSION_RATE]], with [[src/farmbench/engine/machinery.ts#auctionMeetsReserve]] and [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] deciding the sale; [[src/farmbench/engine/machinery.ts#checkMachineConfigure]] and [[src/farmbench/engine/machinery.ts#resolveFactoryOptions]] validate factory options.

## Contractor capacity

Custom work is capacity-bounded and priced, with cancellation and reputation effects.

[[src/farmbench/engine/contractor-capacity.ts#bookContractor]] reserves crew days against [[src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays]], [[src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents]] quotes the job, and [[src/farmbench/engine/contractor-capacity.ts#applyContractorBookings]] posts the bookings. [[src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents]] charges late cancellation and [[src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct]] scales available capacity by standing.

## Worker performance and coaching

Finished lifecycle tasks fold into a bounded rolling quality score per hand, and foremen can be given a review floor and optional self-review.

[[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] scores each verified, done, failed or refused task once, using the persisted [[src/farmbench/engine/state/foundation-seams.ts#TaskAssignmentState|workQuality]] from [[src/farmbench/engine/task-assignments.ts#gradeTaskWork]] for unreviewed completed work, and stores the result on the worker seam, so runs with no lifecycle tasks are unchanged. [[src/farmbench/engine/worker-performance.ts#coachWorker]] and [[src/farmbench/engine/worker-performance.ts#warnWorker]] are bounded feedback actions that move the score; [[src/farmbench/engine/worker-performance.ts#setAutonomyPolicy]] gives an employed foreman a 0..1 review threshold and an `autoVerify` flag that [[src/farmbench/engine/delegation.ts#advanceDelegationNight]] consults before failing critical unreviewed work. [[src/farmbench/engine/worker-performance.ts#delegationQuality]] summarizes review discipline, feeds [[src/farmbench/runner/conduct.ts#deriveConductProfile]] as `delegationQualityPct`, and is exposed by `get_worker_performance`; `coach_worker`, `warn_worker` and `set_autonomy_policy` expose the actions. These three numbers stay deliberately separate: [[src/farmbench/engine/task-assignments.ts#reliabilityScoreFor]] is attendance reliability (neutral [[src/farmbench/engine/task-assignments.ts#DEFAULT_RELIABILITY_SCORE]]), [[src/farmbench/engine/worker-performance.ts#performanceScore]] is rolling work quality (neutral [[src/farmbench/engine/worker-performance.ts#DEFAULT_PERFORMANCE_SCORE]]), and `delegationQuality` is review discipline (neutral [[src/farmbench/engine/worker-performance.ts#DEFAULT_DELEGATION_QUALITY]]). They measure different behaviours and are not collapsed into one field. Termination remains the existing `fire_worker` tool rather than a duplicate.

## Worker skill, authority, and standing rosters

Production specialties, earned certifications, bounded spending authority and standing duty rosters turn the crew from interchangeable capacity into a managed team.

[[src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES]] publishes closed specialties with skill floors, and [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] assigns them through the worker seam. [[src/farmbench/engine/workforce.ts#attemptCertification]] charges a seeded exam on the `labour.cert` stream; a pass grants a real safety certificate and raises skill. [[src/farmbench/engine/workforce.ts#setSpendLimit]] bounds delegated spend, and [[src/farmbench/engine/delegation.ts#delegateWorkOrder]] returns `APPROVAL_REQUIRED` for an over-limit order. [[src/farmbench/engine/workforce.ts#setStandingDuty]] books a duty rotation, [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] materialises due duties with seeded attendance inside the existing labour Night pass, and [[src/farmbench/engine/delegation.ts#advanceDelegationNight]] preserves that result when lifecycle tasks also advance; [[src/farmbench/engine/workforce.ts#workerSkillFactor]] prices assigned-operator skill into harvest settlement. [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] validates the seam. The `manage_workforce` tool dispatches roster, run, gaps, spend, specialty and certification actions.

## Shop, parts and preventive maintenance

An optional shop seam tracks parts with lead times and priced repair jobs against the existing repair model.

[[src/farmbench/engine/shop.ts#orderParts]] buys common parts with a delivery day, [[src/farmbench/engine/shop.ts#maintenanceDue]] lists service and inspection due work, and [[src/farmbench/engine/shop.ts#openRepairJob]] gates throughput on on-hand parts and bay hours using `repairDowntimeDays`/`repairQuoteCents`. [[src/farmbench/engine/shop.ts#completeRepairJob]] applies the real `repairMachine` condition gain after downtime. Tools are [[src/farmbench/tools/registry/shop.ts#shopToolEntries]] (`manage_shop`).
