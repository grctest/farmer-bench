# Stage 2 — Bulk tiers and purchase (fuel-logistics farmer)

## Stage verdict

**Functional.** `refuel` validates integer litres, uses one state/catalog-derived quote for yard and pump branches, applies 500 L/1,000 L bulk tiers and a delivery fee, and rejects caller prices because no price argument exists.

## Scope

`refuel` with no `machineId` for yard delivery, `refuel` with `machineId` for machine fill, and `order_input` for diesel; integer litres, tiers, delivery fee, catalog/macro/shock quote, caller-price rejection and canonical price owner.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `refuel` in `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, M/A/E; `order_input` in `src/farmbench/tools/registry/inputs.ts#inputsToolEntries:33` | source-verified |
| Provider schema / aliases | `machineId`, `litres`, `source:'yard'|'pump'`, `grade:'summer'|'winter'`; no price argument | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool`; handler rejects non-integer/non-positive litres | source-verified |
| Handler | `refuel` computes `dieselCentsPerL` from `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` using catalog product, `state.supplyShocks`, `state.market` and clock | source-verified |
| Engine mutation | `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`, `src/farmbench/engine/machinery.ts#refuelTank`; pump and yard branches mutate tank/lots and post costs | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#deliverDueFuel` resolves scheduled yard deliveries | source-verified |
| Persisted state / invariants | Machine `fuelTankL`, inventory diesel lots, `scheduled` fuel deliveries, prepaid expenses; `assertStateInvariants` | source-verified |
| Observation | Result data includes cost, discount rate and reserve; `get_machinery_status` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` posts fuel expense/prepaid; cash↔inventory in `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |

## Positive path

Yard restock of 1,000 L schedules next-morning delivery at the 5% bulk tier with the shared state-derived quote; a machine fill draws from the yard and schedules any shortfall at the discounted delivered cost.

## Negative / guard path

Non-integer or non-positive litres → `VALIDATION_ERROR`; invalid `source`/`grade` → `VALIDATION_ERROR`; capacity breach → `TANK_CAPACITY`; insufficient cash → `INSUFFICIENT_FUNDS`. Affordability uses `fuelDeliveryCostCents`, matching the posted charge.

## Citations

`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `src/farmbench/engine/fuel-pricing.ts#fuelBulkDiscountRate`, `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`, `src/farmbench/engine/machinery.ts#refuelTank`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.
