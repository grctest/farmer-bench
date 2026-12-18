# Stage 5: Operation, capacity, buffers and refuel

**Stage verdict: Partially functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `areaRateAcH` published in work-order status and `get_machinery_status` `acresPerHour` |
| Reachable | PASS | 9 ac/h capacity resolves from the bound implement's catalog row |
| Executed | PASS | scheduler advances acres by `areaRateAcH × productiveHours`; seed debited once on bind |
| Effective | PARTIAL | acres/day and operator-hours are real; no explicit 9 ac/h seed-buffer disclosure (finding) |
| Observable and recoverable | PASS | `capacityTruthView` names implement/tractor/crop/fuel/crew constraint; shortfall `order_input` |
| Settled and durable | PASS | fuel/wear/seed ledger postings once per order; invariants at tick |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action.** `plant_field` (helper `createPlantingWorkOrder`); `get_action_capacity`, `get_work_orders`, `get_machinery_status`.
- **Registration / availability.** Work-order tools bound to phase `M/A/E`; capacity readouts phase `'*'`.
- **Handler / capacity resolution.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`: resolves the bound implement's catalog row via `implementIds`, uses `working_width_m = 12.2` for `planForZoneRequest` geometry, and **overrides** the planned rate with `catalogAcresPerHour = 9` into persisted `areaRateAcH` (lines 625–707, 1351). `working_speed_kph` is null on the planter, so geometry falls back to `PUBLISHED_WORK_SPEED_KMH = 6`; the 8 kph constant (`machinery.ts#SWITCH_TRAVEL_KMH`) applies to the 0.5 h attachment switch (stage 2).
- **Scheduler progression.** `scheduler/index.ts#runScheduler`: `productiveHours = hours × machineWorkRateFactor(tractor.condition) × machineWorkRateFactor(attach.condition) × (1 - slip)` (lines 1108–1115); `advanceWorkOrder` converts those hours into acres at the persisted rate. A degraded 0.8–0.9 factor (condition 40–69) therefore reduces real acres completed at 9 ac/h. Switch hours are charged before productive hours (lines 1092–1105).
- **Seed / operator / fuel.** `consumeSeedInventoryForPlantOrder` debits `seedUnits` once at first binding with `seedSettled` stamped; shortfall → `SEED_INVENTORY_SHORTFALL` + `order_input` (lines 1440–1477). Operator hours pass through `recordOperatorHoursWorked`/`slipForOperator`. Diesel is charged only through the power unit: `isPowerUnit = boundId === machine.machineId`, and fuel burn is gated on `machine.fuelTankL !== undefined` (`machinery-system.ts`, lines 352, 381–409). The planter's catalog `fuel_l_per_hour: null` and `fuel_capacity_l: null` mean no phantom implement fuel; tractor burn uses `dieselQuoteCentsPerL` plus terrain/calibration uplift (`scheduler/index.ts#postWorkOrderCosts`).
- **Persisted state / invariants / observation / ledger.** `workOrder.areaRateAcH`, `progressPct`, `seedSettled`, `lastProgressHours`; ledger `seed`/`cash|inventory`, `fuel`/`cash` postings; `capacityTruthView` publishes the governing constraint. `assertStateInvariants` validates order/effect/ledger coupling.
- **Exact symbols / evidence.** `registry-work-orders.ts#createOperationWorkOrder`, `scheduler/index.ts#runScheduler`, `input-market.ts#consumeSeedInventoryForPlantOrder`, `machinery.ts#machineFuelBurnL`, `#dieselQuoteCentsPerL`, `scheduler/capacity.ts#capacityTruthView`. **Source-verified.**

## Entity-specific checks

- One breakdown late in a 9 ac/h window exposes more unplanted acres: acres advanced are a direct function of the persisted rate and productive hours; a degraded/grounded implement reduces them (stage 6).
- Seed is debited for the full order at binding, not fabricated per day; a shortfall leaves the order queued without creating a stand or charging cash.
- No explicit seed reserve sized from `areaRateAcH` is published — the prompt's "seed buffer sized for 9 ac/h" is only partially met (`PL16-SEED-BUFFER`, Low).

## Findings

- `PL16-SEED-BUFFER` **Low** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
