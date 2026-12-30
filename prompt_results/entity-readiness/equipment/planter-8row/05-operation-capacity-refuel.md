# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict: Partially functional** (source-verified).

Capacity, seed draw, operator hours, travel/attach time and the tractor-only
fuel regime are all live. One consequence is missing: the uncalibrated
planter's 8% draft fuel uplift is not passed into the live Night tank draw (F-02)
and the planter's own condition does not scale the work rate (F-06).

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| 6.1 m width feeds geometry | `planOperationCapacity` via `capacityRow.working_width_m` | source-verified | Pass |
| 5 ac/h drives acres advanced | `planOperationCapacity` → `order.areaRateAcH = acres_per_hour`; `advanceWorkOrder` `hours * areaRateAcH` | source-verified | Pass |
| seed inventory debited when order bound | `requireSeedInventoryForPlantOrder` + `consumeSeedInventoryForPlantOrder` | source-verified | Pass |
| seed expense posted once | `postPlantingSeedExpense` / `seedSettled` | source-verified | Pass |
| short seed buffer queue path with next tool | scheduler `SEED_INVENTORY_SHORTFALL` → `order_input` (creation refunds `INSUFFICIENT_INVENTORY` + `order_input`) | source-verified | Pass |
| operator hours charged | scheduler `advanceWorkOrder` / crew slots / `slipForOperator` | source-verified | Pass |
| implement is tractor-drawn, no onboard tank | `equipment.json` `fuel_capacity_l: null`, `fuel_l_per_hour: null`; `catalogFuelStamp` returns `{}` | source-verified | Pass |
| diesel charged through tractor tank only; no phantom tank | `fuelCapacityFor` null for planter; machinery tick draws only `isPowerUnit` | source-verified | Pass |
| `machineFuelBurnL` / `dieselQuoteCentsPerL` live | `machinery.ts`; scheduler/`postWorkOrderCosts`, tick draw | source-verified | Pass |
| travel at 8 kph + attach time charged | `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH` / `travelSpeedKphFor`; `switchHoursPending` + `switchKm` | source-verified | Pass |
| planter calibration fuel uplift charged on live draw | `regimeFuelUplift` call in `createMachinerySystem` | source-verified | **Fail (F-02)** |
| planter condition scales work rate | scheduler `conditionScalingAttachment` (till/weed only) | source-verified | Gap (F-06) |

## Complete trace

- **Public tool / schema:** `plant_field` (order creation) → `start_work_order`
  / automatic scheduler; `get_work_order_status`;
  `get_action_capacity` for the day's capacity; `refuel` for the tractor.
- **Registration / availability:** field-work + scheduler + machinery domains
  in the opening state; phase-gated `M/A/E` for mutations.
- **Handler:** `createPlantingWorkOrder` / zoned variant call
  `planOperationCapacity` with the catalog planter row (5 ac/h, 6.1 m),
  record the plan; `requireSeedInventoryForPlantOrder` refuses with
  `INSUFFICIENT_INVENTORY` if supply is short; on a bound order
  `consumeSeedInventoryForPlantOrder` debits seed and `postPlantingSeedExpense`
  posts the expense.
- **Engine mutation:** `advanceWorkOrder` advances `progressPct` by
  `hours * areaRateAcH` scaled by `machineWorkRateFactor(tractor)` (+
  `(1 - slip)`); produces `lastProgressHours`, `lastProgressTick`.
- **Scheduler / Night:** scheduler computes productive hours with operator
  slip, advances, posts harvest/seed settlements, and calls `postWorkOrderCosts`
  (fuel skipped for onboard tanks; wear posted). The machinery tick draws the
  tractor's `fuelTankL` by `machineFuelBurnL(hours, fuelRateLPerHour(...), uplift)`
  (withterrain uplift and weight/quality uplift). Tank dry pauses the order.
- **Persisted state:** `workOrders[].{acres,plan,progressPct,lastProgressHours,lastProgressTick}`;
  `machinery.machines[].fuelTankL`, `engineHours`; `inventory` seed lots;
  `ledger` seed + fuel entries.
- **Observation / alert:** `get_machinery_status` exposes `fuelTankL`,
  `fuelCapacityL`, `lowFuelReserve`, `usableFuelL`, `inFuelRegime`; `FUEL_RESERVE_LOW`,
  `FUEL_GELLING_RISK`, `FUEL_EMPTY`, `SEED_INVENTORY_SHORTFALL` code +
  `order_input`/`refuel` next tools.
- **Ledger / NAV:** seed debit + inventory/cash credit; fuel is expensed at
  `refuel` (asset `fuel`/`diesel`); tractor wear is posted as repairs; NAV counts
  seed lots and machine resale.
- **Invariants:** work-order progress and acres bounded; machine fuel bounded;
  state invariants run post-invoke.

## Findings touching this stage

- F-02 (Medium): uncalibrated-planter fuel uplift absent from the live Night
  tank draw.
- F-06 (Low): planter condition does not scale planting rate (tractor only).
