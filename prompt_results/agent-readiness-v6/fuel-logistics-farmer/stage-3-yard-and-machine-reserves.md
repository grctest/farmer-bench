# Stage 3 — Yard and machine reserves (fuel-logistics farmer)

## Stage verdict

**Functional (with a design observation).** Yard capacity includes incoming orders, machine capacity and the 5 L unreachable reserve are enforced, and `TANK_FULL`/`TANK_CAPACITY` rejections are specific. No enforceable yard reserve floor exists; only the machine reserve is a mechanic.

## Scope

2,000 L yard capacity including incoming orders, machine capacity and 5 L unreachable reserve, `TANK_FULL`/`TANK_CAPACITY` rejection, and whether a yard reserve floor exists.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `refuel` M/A/E in `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | source-verified |
| Provider schema / aliases | `machineId`, `litres`, `source`, `grade`; result publishes `fuelReserveL`/`litresAboveReserve` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | Capacity check at `machinery-logistics.ts:343-357` uses `yardStock + pendingIncoming + shortfall > YARD_TANK_CAPACITY_L`; machine branch checks `TANK_FULL` | source-verified |
| Engine mutation | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `#refuelTank`, `#fuelBurnAgainstReserve` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#deliverDueFuel`, burn draw via `fuelBurnAgainstReserve` | source-verified |
| Persisted state / invariants | Machine `fuelTankL`, scheduled deliveries, inventory lots; `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/machinery.ts#lowFuelReserveObservation` and `get_machinery_status` | source-verified |
| Ledger / NAV / scoring | Prepaid/cost postings via `postLedgerEntry`; machinery and inventory in `scoreFarmRun` | source-verified |

## Positive path

A machine fill cannot draw below 5 L; a burn that would cross the reserve pauses the work order, and a yard restock that would exceed 2,000 L after pending deliveries is refused.

## Negative / guard path

`TANK_CAPACITY` returns on-hand/incoming/requested litres; `TANK_FULL` on a full machine tank. No yard reserve floor is enforced, so the "never breach reserve" edge applies only to machines; adding one is a product decision, not a defect fix.

## Citations

`src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `src/farmbench/engine/machinery.ts#refuelTank`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`, `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F-82-5 — Low — no enforceable yard reserve floor; document the machine-only reserve or add a bounded yard floor if the persona requires one.
