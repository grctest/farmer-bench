# Stage 7 — Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional** (machine capacity, fuel rate/reserve, partial-field boundaries and refuel queues are live; cooler capacity is advisory at the cut itself — FC-M1).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Cut-stem/cooler capacity gates bunch acceptance | source-verified | `infrastructure-assets.ts#flowerCoolerCapacityGate` (506) returns `COOLER_FULL` with remaining-bunch data; `storage.ts#holdFlowers` (1803–1806) enforces it non-destructively |
| Full cooler blocks hold with a next step | source-verified | `COOLER_FULL` data carries `enablingTool: sell_product`, capacity/held/remaining counts |
| Diesel follows published price/bands with a reserve | source-verified | `machinery.ts#machineFuelBurnL` (1552), `#dieselQuoteCentsPerL`, `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelDeliveryCostCents`, `#FUEL_TANK_RESERVE_L = 5` |
| Empty tank queues refuel instead of completing | source-verified | `machine-capability.ts#machineCapabilityVerdict` `FUEL_EMPTY` (290–305) with `enablingTool: refuel`; pre-flight fuel gate in activation (961+) |
| Condition, service-hours and weather scale cut rate | source-verified | `scheduler/index.ts#runScheduler` uses `machineWorkRateFactor(condition)` (1111); `applyMachineWear` uses `weatherWearMultiplier`; `machineHoursUntilService` (240) |
| Partial field stops at stored boundary | source-verified | `scheduler/work-orders.ts#coverageGridForOrder`/`#rasterizeOrderCoverage`, `#commitZone`, `#isOrderCoverageComplete`; zone commit only for six committable ops, flower harvest records coverage and emits `ZONE_COMPLETE` |
| The cut itself does not check cooler bunch capacity | source-verified | `applyFlowerHarvestCompletion` (1459) calls `flowerCoolingGate` (serviceability) but not `flowerCoolerCapacityGate`; the lot is minted with holding setpoints and no `storageStructureId` |

## Complete trace

- **Public tool/action and exact schema.** `harvest_field` (whole-field or zone-scoped) books the cut; `hold_flowers` moves the lot into a cooler and enforces bunch capacity; `refuel` fills the tank from the yard tank; `get_action_capacity` publishes crew/machine/truck slots; `manage_shop` orders parts.
- **Registration and availability predicate.** `hold_flowers` and `refuel` are in the machinery/storage tool groups; `machineCapabilityVerdict` is the single binding gate used by both activation and dispatch.
- **Handler → engine mutation.** `workOrderFuelBurnL` (machinery-system.ts:873) resolves the burn: the cutter has no onboard tank/rate, and the order's bound `machineId` is the tractor, whose catalog row (7 L/h, 70 L tank) supplies the rate; a tankless implement with no tractor would burn 0 (891–898). `postWorkOrderCosts` debits fuel/wear; `machineFuelBurnL` applies calibration/terrain/quality uplifts. `holdFlowers` stamps `storageStructureId` + setpoints on the lot.
- **Scheduler/Night caller.** Night machinery system applies wear, odometer, service and delivery notices; the scheduler pauses an order whose bound machine hits the fuel reserve or becomes grounded and emits a recovery notice.
- **Persisted state and invariants.** `machine.fuelTankL`, `machine.engineHours/condition`, `lot.quantity/storageStructureId/storageQuality`, work-order coverage masks; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` exposes `hoursUntilService`, fuel reserve view and low-reserve alerts; `observe-alerts.ts#flowerCoolerAlerts` publishes spoilage factor and a capacity gate probe; a full cooler/fuel/grounding refusal names the enabling tool.
- **Ledger/NAV settlement.** Fuel posts through `postWorkOrderCosts` using `dieselQuoteCentsPerL` (catalog/shock/macro aware) plus delivery/bulk pricing; holding posts cooler operating cost via `infrastructure-assets.ts#flowerCoolerOperatingCostCents` once per day.
- **Exact source symbols.** `machinery.ts#machineFuelBurnL`, `#dieselQuoteCentsPerL`, `#FUEL_TANK_RESERVE_L`, `#machineHoursUntilService`; `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelDeliveryCostCents`; `machinery-system.ts#workOrderFuelBurnL`, `#fuelCapacityFor`; `machine-capability.ts#machineCapabilityVerdict` (FUEL_EMPTY/COLD_START_REFUSED); `infrastructure-assets.ts#flowerCoolerCapacityGate`, `#flowerCoolingGate`; `storage.ts#holdFlowers`; `work-orders.ts#coverageGridForOrder`, `#commitZone`.

## Finding in this stage

- **FC-M1** (Medium): cooler bunch capacity is advisory at cut time; a full cooler does not block the cut, only the later `hold_flowers` step. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
