# 06 — Operation, capacity, buffers and refuel

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Diesel base 120¢/L + 15¢ delivery | `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15` (`fuel-pricing.ts`); `dieselQuoteCentsPerL` (`machinery.ts`) | source-verified | PASS |
| 2 | Bulk discounts 2% at 500 L, 5% at 1000 L | `FUEL_BULK_DISCOUNT_TIERS` (`fuel-pricing.ts`) | source-verified | PASS |
| 3 | 5 L reserve enforced before an order starts | `FUEL_TANK_RESERVE_L = 5`, `machineCapabilityVerdict` `fuelTankL <= FUEL_TANK_RESERVE_L` → `FUEL_EMPTY` (`enablingTool: 'refuel'`), `fuelBurnAgainstReserve` | source-verified | PASS — enforced on the tank-bearing unit (the tractor); the roller has no tank (`fuel_capacity_l: null`) |
| 4 | Roller has no onboard tank and cannot refuel | `refuel` handler `catalogEntry.fuel_capacity_l === null` → `POWER_UNIT_REQUIRED` | source-verified | PASS — explicit refusal naming the tractor, no state change |
| 5 | `machineFuelBurnL` runs before the pass | `machineFuelBurnL(hours, rateLPerHour, fuelUplift)` in `createMachinerySystem` | source-verified | PASS — the power unit burns; burn uses `dieselQuoteCentsPerL` at the ledger step |
| 6 | `machineWorkRateFactor` drives ac/h and hours | `scheduler/index.ts` `productiveHours = hours × machineWorkRateFactor(machine.condition) × (attachment factor) × (1 - slip)` | source-verified | PASS — condition scale applied to the roller (attachment condition) |
| 7 | Capacity from the 6.1 m width | `resolveOperationPlan` → `planOperation` (no published `acres_per_hour`, so width × speed × 0.8) | source-verified | PASS — `areaRateAcH` is derived from the 6.1 m implement |
| 8 | Partial fields stop at the stored capacity boundary | `advanceWorkOrder` (`remainingAcres = hours × areaRateAcH`), `progressPct = doneAcres / acres × 100` | source-verified | PASS — a single tick only advances what the window allows; the order stays open |
| 9 | Dry tank queues/pauses, does not silently complete | `createMachinerySystem` dry branch → `pauseWorkOrder(..., 'machine refuel — tank dry', ...)` | source-verified | PASS |
| 10 | Fuel delivery/ordering path | `orderYardFuel` (`refuel` with no machineId), `schedule_delivery` | source-verified | PASS |

## Trace

- **Public tools / actions / schemas.**
  - `refuel` (order 73, phase `M/A/E`, generated schema: `machineId`, `litres`, `source`, `grade`);
  - `start_work_order` (`operation: 'roll'`) creates the order whose `areaRateAcH` is planned from 6.1 m;
  - `get_machinery_status` shows `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`;
  - `get_action_capacity` reports the phase crew/machine slots.
- **Registration and availability predicate.** `machineryToolEntries` / `schedulerToolEntries` →
  `TOOL_REGISTRY`; phase gate only.
- **Handlers.** `refuelToolEntry` (`machinery-logistics.ts`), `createOperationWorkOrder`
  (`registry-work-orders.ts`), `get_action_capacity` (`registry/scheduler.ts`).
- **Engine mutation.** `machineFuelBurnL` computes litres; `fuelBurnAgainstReserve` draws the
  tank; `applyMachineWear` accrues `engineHours`; `advanceWorkOrder` advances acres.
- **Scheduler / Night caller.** `createSchedulerSystem` → `runScheduler` → `advanceWorkOrder`
  (per phase); the machinery-system pass drains fuel and wears the machine after progress;
  `fuelConsumptionPosting` / ledger post for diesel.
- **Persisted state and invariants.** `machine.fuelTankL`, `workOrder.progressPct`,
  `workOrder.lastProgressHours`, `state.ledger`. `assertCoverageInvariants` checks mask runs.
- **Observation / alert.** `get_machinery_status` (`lowFuelReserve`, `usableFuelL`,
  `fuelReserveL`), `FUEL_RESERVE_LOW` notice, `get_action_capacity` (`capacityResources`,
  `crewHours`).
- **Ledger / NAV settlement.** Diesel purchase/posts: `applyEffects` post (fuel expense / cash) at
  the priced `dieselQuoteCentsPerL`; the reserve floor prevents a negative tank.
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#machineFuelBurnL`,
  `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`,
  `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`,
  `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`,
  `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`,
  `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- **Evidence class:** `source-verified`; `tests/unit/entity-readiness/equipment-roller.test.ts`
  (R-08) asserts `refuel` on the roller returns `POWER_UNIT_REQUIRED` and leaves state unchanged
  (`committed-artifact`).

## Findings raised

None.
